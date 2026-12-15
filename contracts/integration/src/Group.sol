// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;
import {AccountRegistry} from "wallets/AccountRegistry.sol";
import {ScoreStorage} from "score-as-a-service/ScoreStorage.sol";
import {DarwinScoreModule} from "darwin-score-module/DarwinScoreModule.sol";
import {DarwinCoreProtocol} from "main-protocol/DarwinCoreProtocol.sol";
import {AgoraGovernor, IVotes, IHooks, TimelockController} from "agora/AgoraGovernor.sol";

/// Read-only subset of IVotes used by Agora. Delegation lives in ScoreStorage.
contract GroupVotes {
    ScoreStorage public immutable scores;
    bytes8 public immutable daoId;

    constructor(ScoreStorage store, bytes8 id) {
        scores = store;
        daoId = id;
    }

    function clock() external view returns (uint48) {
        return scores.clock();
    }

    function CLOCK_MODE() external pure returns (string memory) {
        return "mode=blocknumber&from=default";
    }

    function getPastVotes(address voter, uint256 at) external view returns (uint256) {
        return scores.getPastVotes(daoId, voter, at);
    }

    function getPastTotalSupply(uint256 at) external view returns (uint256) {
        return scores.getPastTotalScore(daoId, at);
    }
}

/// Voting stays pending until someone completes the snapshot and activates the proposal.
contract GroupGovernor is AgoraGovernor {
    mapping(uint256 => uint256) private deadlines;
    constructor(GroupVotes votes, TimelockController lock)
        AgoraGovernor(1, 21600, 0, 5000, IVotes(address(votes)), lock, address(lock), address(lock), IHooks(address(0)))
    {}

    function activate(uint256 proposal) external {
        uint256 snapshot = proposalSnapshot(proposal);
        require(snapshot != 0 && snapshot < clock() && deadlines[proposal] == 0, "Not ready");
        token().getPastTotalSupply(snapshot);
        deadlines[proposal] = clock() + votingPeriod();
    }

    function proposalDeadline(uint256 proposal) public view override returns (uint256) {
        return deadlines[proposal] == 0 && proposalSnapshot(proposal) != 0 ? type(uint48).max : deadlines[proposal];
    }

    function state(uint256 proposal) public view override returns (ProposalState) {
        if (deadlines[proposal] == 0 && proposalSnapshot(proposal) != 0) {
            // Keep the base cancellation state visible while waiting for the snapshot.

            ProposalState status = super.state(proposal);
            return status == ProposalState.Active ? ProposalState.Pending : status;
        }
        return super.state(proposal);
    }
}

// Deploy directly from the creator's wallet. Setup authority exists only during construction.
contract Group {
    bytes8 public immutable daoId;
    AgoraGovernor public immutable governor;
    TimelockController public immutable timelock;
    string public name;
    string public description;
    address[] public founders;
    mapping(address => bool) public founder;
    event Created(bytes8 indexed id, address indexed creator, address governor, address timelock);

    constructor(
        AccountRegistry accounts,
        DarwinScoreModule module,
        string memory title,
        string memory details,
        bytes32[] memory ids
    ) {
        require(ids.length > 0 && ids[0] == accounts.walletAccount(msg.sender) && ids[0] != 0, "Creator required");
        _profile(title, details);
        ScoreStorage store = ScoreStorage(address(module.scoreStorage()));
        bytes8 id = store.createDao(address(this));
        daoId = id;
        store.updateScoreModule(id, address(this), true);
        for (uint256 i; i < ids.length; i++) {
            address member = accounts.accountAddress(ids[i]);
            require(member != address(0) && !founder[member], "Invalid member");
            founder[member] = true;
            founders.push(member);
            store.updateScore(id, member, 1);
        }
        store.updateScoreModule(id, address(this), false);
        store.updateScoreModule(id, address(module), true);
        module.updateRecordRule(id, true, 1);
        DarwinCoreProtocol(module.darwinCoreProtocol()).updateJournalScoreModule(id, address(module));
        TimelockController lock = new TimelockController(1 days, new address[](0), new address[](0), address(this));
        timelock = lock;
        GroupVotes votes = new GroupVotes(store, id);
        governor = new GroupGovernor(votes, lock);
        lock.grantRole(lock.PROPOSER_ROLE(), address(governor));
        lock.grantRole(lock.CANCELLER_ROLE(), address(governor));
        lock.grantRole(lock.EXECUTOR_ROLE(), address(governor));
        lock.renounceRole(lock.DEFAULT_ADMIN_ROLE(), address(this));
        store.updateDaoExecutor(id, address(lock));
        emit Created(id, msg.sender, address(governor), address(lock));
    }

    function updateProfile(string calldata title, string calldata details) external {
        require(msg.sender == address(timelock), "Only timelock");
        _profile(title, details);
    }

    function _profile(string memory title, string memory details) private {
        require(
            bytes(title).length > 0 && bytes(title).length <= 128 && bytes(details).length > 0
                && bytes(details).length <= 1024,
            "Invalid profile"
        );
        name = title;
        description = details;
    }
}
