// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";

contract SecurityTest is SystemFixture {
    function test_ExternalActorCannotChangeJournalDaoOrAwardScore() public {
        bytes8 journal = _createJournal(1);
        vm.startPrank(alice);
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalScoreModule(journal, address(0));
        vm.expectRevert("Not the DAO executor");
        scoreModule.updateRecordRule(journal, true, 100);
        vm.expectRevert("Not the DAO executor");
        scoreStorage.updateScoreModule(journal, alice, true);
        vm.expectRevert("Not Darwin Core Protocol");
        scoreModule.recordCreated(journal, alice);
        vm.stopPrank();
        _record(journal, alice);
        assertEq(scoreStorage.getScore(journal, alice), 1);
    }

    function test_FailedScoreUpdateRollsBackRecord() public {
        bytes8 journal = _createJournal(1);
        scoreStorage.updateScoreModule(journal, address(scoreModule), false);
        vm.expectRevert("Not a score module");
        _record(journal, alice);
        assertEq(scoreStorage.getScore(journal, alice), 0);
        scoreStorage.updateScoreModule(journal, address(scoreModule), true);
        _record(journal, alice);
        protocol.updateJournalRoles(journal, bob, true);
        vm.prank(bob);
        protocol.verify(alice, 1);
    }
}
