// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";

contract GasBenchmarksTest is SystemFixture {
    function test_RepeatJournalRecord() public {
        bytes8 journal = _createJournal(1);
        _record(journal, alice);
        vm.roll(block.number + 1);
        vm.prank(alice);
        uint256 gasBefore = gasleft();
        protocol.createRecord(journal, true, "Corvus corax", true, 1, "ipfs://record", 123, 10, 20, 1, 1);
        emit log_named_uint("repeat journal gas", gasBefore - gasleft());
        assertEq(scoreStorage.getScore(journal, alice), 2);
    }

    function test_SnapshotBatchForTenParticipants() public {
        bytes8 journal = _createJournal(1);
        for (uint256 i; i < 10; ++i) {
            _record(journal, address(uint160(1000 + i)));
        }
        uint48 snapshot = scoreStorage.clock();
        vm.roll(snapshot + 1);
        scoreStorage.startTotalScoreSnapshot(journal, snapshot);
        uint256 gasBefore = gasleft();
        scoreStorage.processTotalScoreSnapshot(journal, snapshot, 10);
        emit log_named_uint("snapshot gas for 10 participants", gasBefore - gasleft());
        assertEq(scoreStorage.getPastTotalScore(journal, snapshot), 10);
    }
}
