// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";
import {ScoreStorage} from "score-as-a-service/ScoreStorage.sol";

contract DaoForkTest is SystemFixture {
    function test_ForkInheritsScoresAndResetsDelegation() public {
        bytes8 journal = _createJournal(2);
        _record(journal, alice);
        vm.prank(alice);
        scoreStorage.delegate(journal, bob);
        uint48 snapshot = scoreStorage.clock();
        vm.roll(snapshot + 1);
        _finalize(journal, snapshot);
        assertEq(scoreStorage.getPastVotes(journal, bob, snapshot), 2);

        ScoreStorage.ConnectionInput[] memory sources = new ScoreStorage.ConnectionInput[](0);
        vm.prank(bob);
        bytes8 fork = scoreStorage.forkDao(journal, snapshot, address(this), sources);
        assertEq(scoreStorage.getScore(fork, alice), 2);
        assertEq(scoreStorage.delegates(fork, alice), alice);
        _record(journal, alice);
        assertEq(scoreStorage.getScore(journal, alice), 4);
        assertEq(scoreStorage.getScore(fork, alice), 2);
        scoreStorage.updateScoreModule(fork, address(this), true);
        scoreStorage.updateScore(fork, alice, 3);
        assertEq(scoreStorage.getScore(fork, alice), 5);
        assertEq(scoreStorage.getScore(journal, alice), 4);
    }
}
