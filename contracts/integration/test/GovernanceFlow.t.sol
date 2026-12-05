// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";

contract GovernanceFlowTest is SystemFixture {
    function test_ObservationVotingSnapshotRemainsStable() public {
        bytes8 journal = _createJournal(3);
        _record(journal, alice);
        _record(journal, bob);
        vm.prank(alice);
        scoreStorage.delegate(journal, bob);
        uint48 proposalBlock = scoreStorage.clock();
        uint48 proposalSnapshot = proposalBlock + 2;
        vm.roll(proposalSnapshot);
        _record(journal, alice);
        vm.roll(proposalSnapshot + 1);
        vm.prank(alice);
        scoreStorage.delegate(journal, alice);
        _record(journal, bob);
        _finalize(journal, proposalSnapshot);
        assertEq(scoreStorage.getPastVotes(journal, bob, proposalSnapshot), 9);
        assertEq(scoreStorage.getPastVotes(journal, alice, proposalSnapshot), 0);
        assertEq(scoreStorage.getPastTotalScore(journal, proposalSnapshot), 9);
        assertEq(scoreStorage.getScore(journal, bob), 6);
    }
}
