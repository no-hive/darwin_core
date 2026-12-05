// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

interface IScoreStorage {
    function moduleScores(bytes8 daoId, address module, address participant) external view returns (uint256);
    function updateScore(bytes8 daoId, address participant, uint256 newScore) external;
    function getDaoExecutor(bytes8 daoId) external view returns (address);
}

contract DarwinScoreModule {
    ///////////////////////////////////////////
    // EVENTS
    ///////////////////////////////////////////

    // forgefmt: disable-next-item
    event RecordScoreUpdated(
        bytes8 indexed journalId,
        address indexed owner,
        uint256 score
    );
    // forgefmt: disable-next-item
    event RecordRuleUpdated(
        bytes8 indexed daoId,
        bool enabled,
        uint256 scorePerRecord
    );

    ///////////////////////////////////////////
    // STORAGE
    ///////////////////////////////////////////

    address public immutable darwinCoreProtocol;
    IScoreStorage public immutable scoreStorage;

    struct RecordRule {
        bool enabled;
        uint256 scorePerRecord;
    }

    mapping(bytes8 => RecordRule) public recordRules;

    ///////////////////////////////////////////
    // CONSTRUCTOR
    ///////////////////////////////////////////

    constructor(address protocol, address storageAddress) validAddress(protocol) validAddress(storageAddress) {
        require(protocol.code.length != 0 && storageAddress.code.length != 0, "Invalid contract");
        darwinCoreProtocol = protocol;
        scoreStorage = IScoreStorage(storageAddress);
    }

    ///////////////////////////////////////////
    // MAIN FUNCTIONS
    ///////////////////////////////////////////

    // Award score for a new record in its journal DAO.
    function recordCreated(bytes8 journalId, address owner) external validAddress(owner) {
        require(msg.sender == darwinCoreProtocol, "Not Darwin Core Protocol");
        RecordRule storage rule = recordRules[journalId];
        if (!rule.enabled) return;
        uint256 score = scoreStorage.moduleScores(journalId, address(this), owner) + rule.scorePerRecord;
        emit RecordScoreUpdated(journalId, owner, score);
        scoreStorage.updateScore(journalId, owner, score);
    }

    ///////////////////////////////////////////
    // SERVICE FUNCTIONS
    ///////////////////////////////////////////

    // Update the record score rule for a DAO.
    function updateRecordRule(bytes8 daoId, bool enabled, uint256 scorePerRecord) external {
        require(msg.sender == scoreStorage.getDaoExecutor(daoId), "Not the DAO executor");
        require(!enabled || scorePerRecord != 0, "Invalid record score");
        recordRules[daoId] = RecordRule(enabled, scorePerRecord);
        emit RecordRuleUpdated(daoId, enabled, scorePerRecord);
    }

    ///////////////////////////////////////////
    // MODIFIERS
    ///////////////////////////////////////////

    modifier validAddress(address account) {
        require(account != address(0), "Invalid address");
        _;
    }
}
