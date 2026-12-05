// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";

contract DaoRecognitionTest is SystemFixture {
    function test_RecordsFlowThroughMultipleRecognitionPaths() public {
        bytes8 journal = _createJournal(4);
        bytes8 left = scoreStorage.createDao(address(this));
        bytes8 right = scoreStorage.createDao(address(this));
        bytes8 parent = scoreStorage.createDao(address(this));
        scoreStorage.updateConnection(left, journal, 5e17, true);
        scoreStorage.updateConnection(right, journal, 5e17, true);
        scoreStorage.updateConnection(parent, left, 1e18, true);
        scoreStorage.updateConnection(parent, right, 1e18, true);
        scoreStorage.updateConnection(journal, parent, 1e18, true);
        _record(journal, alice);
        uint48 snapshot = scoreStorage.clock();
        assertEq(scoreStorage.getScore(parent, alice), 4);
        vm.roll(snapshot + 1);
        scoreStorage.updateConnection(left, journal, 1e18, true);
        assertEq(scoreStorage.getPastScore(parent, alice, snapshot), 4);
        assertEq(scoreStorage.getScore(parent, alice), 6);
        _finalize(parent, snapshot);
        assertEq(scoreStorage.getPastTotalScore(parent, snapshot), 4);
    }
}
