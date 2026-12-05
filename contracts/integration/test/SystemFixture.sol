// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";
import {DarwinCoreProtocol} from "main-protocol/DarwinCoreProtocol.sol";
import {DarwinScoreModule} from "darwin-score-module/DarwinScoreModule.sol";
import {ScoreStorage} from "score-as-a-service/ScoreStorage.sol";

abstract contract SystemFixture is Test {
    DarwinCoreProtocol internal protocol;
    DarwinScoreModule internal scoreModule;
    ScoreStorage internal scoreStorage;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public virtual {
        protocol = new DarwinCoreProtocol();
        scoreStorage = new ScoreStorage();
        scoreModule = new DarwinScoreModule(address(protocol), address(scoreStorage));
    }

    function _createJournal(uint256 award) internal returns (bytes8 daoId) {
        daoId = scoreStorage.createDao(address(this));
        scoreStorage.updateScoreModule(daoId, address(scoreModule), true);
        scoreModule.updateRecordRule(daoId, true, award);
        protocol.updateJournalExecutor(daoId, address(this));
        protocol.updateJournalScoreModule(daoId, address(scoreModule));
    }

    function _record(bytes8 daoId, address author) internal {
        vm.prank(author);
        protocol.updateRecord(daoId, "Corvus corax", true, 1, "ipfs://record", 123, 10, 20, 1, 1, false);
    }

    function _finalize(bytes8 daoId, uint48 timepoint) internal {
        scoreStorage.startTotalScoreSnapshot(daoId, timepoint);
        (,,,, bool finalized) = scoreStorage.totalScoreSnapshots(daoId, timepoint);
        if (!finalized) scoreStorage.processTotalScoreSnapshot(daoId, timepoint, type(uint256).max);
    }
}
