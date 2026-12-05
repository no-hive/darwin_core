// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";
import {ScoreStorage} from "../src/ScoreStorage.sol";

contract ScoreStorageTest is Test {
    ScoreStorage internal storageContract;
    address internal executor = makeAddr("executor");
    address internal module = makeAddr("module");
    address internal participant = makeAddr("participant");
    bytes8 internal daoId;

    function setUp() public {
        storageContract = new ScoreStorage();
        daoId = storageContract.createDao(executor);
        vm.prank(executor);
        storageContract.updateScoreModule(daoId, module, true);
    }

    function test_ModuleCanOnlyUpdateItsOwnContribution() public {
        address otherModule = makeAddr("otherModule");
        vm.prank(executor);
        storageContract.updateScoreModule(daoId, otherModule, true);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 9);
        vm.prank(otherModule);
        storageContract.updateScore(daoId, participant, 5);
        vm.prank(otherModule);
        storageContract.updateScore(daoId, participant, 0);
        assertEq(storageContract.moduleScores(daoId, module, participant), 9);
        assertEq(storageContract.moduleScores(daoId, otherModule, participant), 0);
    }

    function test_OnlyExecutorManagesModules() public {
        vm.expectRevert("Not the DAO executor");
        storageContract.updateScoreModule(daoId, module, false);
        vm.prank(executor);
        storageContract.updateScoreModule(daoId, module, false);
        vm.prank(module);
        vm.expectRevert("Not a score module");
        storageContract.updateScore(daoId, participant, 9);
    }

    function test_DaoIdsAreDistinctAndExecutorIsRequired() public {
        vm.expectRevert("Invalid address");
        storageContract.createDao(address(0));
        assertTrue(storageContract.createDao(executor) != daoId);
    }

    function test_RecognitionPathsAndHistoricalWeights() public {
        bytes8 left = storageContract.createDao(executor);
        bytes8 right = storageContract.createDao(executor);
        bytes8 root = storageContract.createDao(executor);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 8);
        vm.startPrank(executor);
        storageContract.updateConnection(left, daoId, 5e17, true);
        storageContract.updateConnection(right, daoId, 5e17, true);
        storageContract.updateConnection(root, left, 1e18, true);
        storageContract.updateConnection(root, right, 1e18, true);
        storageContract.updateConnection(daoId, root, 1e18, true);
        vm.stopPrank();
        uint48 snapshotBlock = storageContract.clock();
        assertEq(storageContract.getScore(root, participant), 8);
        vm.roll(snapshotBlock + 1);
        vm.prank(executor);
        storageContract.updateConnection(left, daoId, 1e18, true);
        assertEq(storageContract.getPastScore(root, participant, snapshotBlock), 8);
        assertEq(storageContract.getScore(root, participant), 12);
    }

    function test_BatchedSnapshotUsesHistoricalParticipantsAndScores() public {
        address laterParticipant = makeAddr("laterParticipant");
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 7);
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        vm.startPrank(module);
        storageContract.updateScore(daoId, participant, 12);
        storageContract.updateScore(daoId, laterParticipant, 50);
        vm.stopPrank();
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        vm.expectRevert("Snapshot not finalized");
        storageContract.getPastTotalScore(daoId, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 1);
        assertEq(storageContract.getPastTotalScore(daoId, snapshotBlock), 7);
        vm.expectRevert("Snapshot not active");
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 1);
    }

    function test_DelegationSnapshotAndCancellationBetweenBatches() public {
        address bob = makeAddr("bob");
        vm.startPrank(module);
        storageContract.updateScore(daoId, participant, 10);
        storageContract.updateScore(daoId, bob, 5);
        vm.stopPrank();
        vm.prank(participant);
        storageContract.delegate(daoId, bob);
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 1);
        vm.prank(participant);
        storageContract.delegate(daoId, participant);
        vm.prank(bob);
        storageContract.delegate(daoId, makeAddr("carol"));
        vm.expectRevert("Snapshot not finalized");
        storageContract.getPastVotes(daoId, bob, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 1);
        assertEq(storageContract.getPastVotes(daoId, participant, snapshotBlock), 0);
        assertEq(storageContract.getPastVotes(daoId, bob, snapshotBlock), 15);
        assertEq(storageContract.getPastTotalScore(daoId, snapshotBlock), 15);

        uint48 nextSnapshot = storageContract.clock();
        vm.prank(bob);
        storageContract.delegate(daoId, bob);
        vm.roll(snapshotBlock + 2);
        storageContract.startTotalScoreSnapshot(daoId, nextSnapshot);
        storageContract.processTotalScoreSnapshot(daoId, nextSnapshot, 2);
        assertEq(storageContract.getPastVotes(daoId, participant, nextSnapshot), 10);
        assertEq(storageContract.getPastVotes(daoId, bob, nextSnapshot), 5);
        assertEq(storageContract.getPastVotes(daoId, bob, snapshotBlock), 15);
    }

    function test_DelegationIsPerDaoAndDoesNotChain() public {
        address bob = makeAddr("bob");
        address carol = makeAddr("carol");
        bytes8 otherDao = storageContract.createDao(executor);
        vm.startPrank(module);
        storageContract.updateScore(daoId, participant, 10);
        storageContract.updateScore(daoId, bob, 5);
        vm.stopPrank();
        vm.prank(participant);
        storageContract.delegate(daoId, bob);
        vm.prank(bob);
        storageContract.delegate(daoId, carol);
        assertEq(storageContract.delegates(otherDao, participant), participant);
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 2);
        assertEq(storageContract.getPastVotes(daoId, bob, snapshotBlock), 10);
        assertEq(storageContract.getPastVotes(daoId, carol, snapshotBlock), 5);
    }

    function test_DelegationAtSnapshotBlockAndForkStartsWithSelfDelegation() public {
        address bob = makeAddr("bob");
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 10);
        uint48 snapshotBlock = storageContract.clock() + 2;
        vm.roll(snapshotBlock);
        vm.prank(participant);
        storageContract.delegate(daoId, bob);
        vm.roll(snapshotBlock + 1);
        vm.prank(participant);
        storageContract.delegate(daoId, participant);
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 1);
        assertEq(storageContract.getPastVotes(daoId, bob, snapshotBlock), 10);
        ScoreStorage.ConnectionInput[] memory sources = new ScoreStorage.ConnectionInput[](0);
        bytes8 fork = storageContract.forkDao(daoId, snapshotBlock, executor, sources);
        assertEq(storageContract.delegates(fork, participant), participant);
        vm.expectRevert("Invalid address");
        vm.prank(participant);
        storageContract.delegate(daoId, address(0));
    }

    function test_ProposalSnapshotIncludesChangesThroughVotingDelay() public {
        uint48 proposalBlock = storageContract.clock();
        uint48 proposalSnapshot = proposalBlock + 3;

        vm.roll(proposalBlock + 1);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 4);

        vm.roll(proposalSnapshot);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 7);
        vm.expectRevert("Snapshot is not in the past");
        storageContract.startTotalScoreSnapshot(daoId, proposalSnapshot);

        vm.roll(proposalSnapshot + 1);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 10);
        storageContract.startTotalScoreSnapshot(daoId, proposalSnapshot);
        storageContract.processTotalScoreSnapshot(daoId, proposalSnapshot, 1);
        assertEq(storageContract.getPastScore(daoId, participant, proposalSnapshot), 7);
        assertEq(storageContract.getPastTotalScore(daoId, proposalSnapshot), 7);
    }

    function test_ForkInheritsSnapshotAndRecognizesSubsequentChanges() public {
        bytes8 source = storageContract.createDao(executor);
        vm.prank(executor);
        storageContract.updateScoreModule(source, module, true);
        vm.startPrank(module);
        storageContract.updateScore(daoId, participant, 10);
        storageContract.updateScore(source, participant, 4);
        vm.stopPrank();
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        storageContract.processTotalScoreSnapshot(daoId, snapshotBlock, 10);
        ScoreStorage.ConnectionInput[] memory sources = new ScoreStorage.ConnectionInput[](1);
        sources[0] = ScoreStorage.ConnectionInput(source, 1e18);
        bytes8 fork = storageContract.forkDao(daoId, snapshotBlock, executor, sources);
        assertEq(storageContract.getScore(fork, participant), 10);
        vm.roll(snapshotBlock + 2);
        vm.prank(module);
        storageContract.updateScore(source, participant, 7);
        assertEq(storageContract.getScore(fork, participant), 13);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, 99);
        assertEq(storageContract.getScore(fork, participant), 13);
        vm.prank(module);
        storageContract.updateScore(source, participant, 0);
        assertEq(storageContract.getScore(fork, participant), 6);
    }

    function test_ConnectionLimitsAndPermissions() public {
        bytes8 source = storageContract.createDao(executor);
        vm.expectRevert("Not the DAO executor");
        storageContract.updateConnection(daoId, source, 1e18, true);
        vm.startPrank(executor);
        vm.expectRevert("Invalid weight");
        storageContract.updateConnection(daoId, source, 1e18 + 1, true);
        vm.expectRevert("Cannot recognize itself");
        storageContract.updateConnection(daoId, daoId, 1e18, true);
        storageContract.updateConnection(daoId, source, 1e18, true);
        for (uint256 i; i < 7; ++i) {
            storageContract.updateConnection(daoId, storageContract.createDao(executor), 1e18, true);
        }
        bytes8 extra = storageContract.createDao(executor);
        vm.expectRevert("Too many connections");
        storageContract.updateConnection(daoId, extra, 1e18, true);
        vm.stopPrank();
    }

    function test_EmptySnapshotAndForkPermission() public {
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        storageContract.startTotalScoreSnapshot(daoId, snapshotBlock);
        assertEq(storageContract.getPastTotalScore(daoId, snapshotBlock), 0);
        ScoreStorage.ConnectionInput[] memory sources = new ScoreStorage.ConnectionInput[](0);
        vm.prank(makeAddr("anyone"));
        bytes8 fork = storageContract.forkDao(daoId, snapshotBlock, executor, sources);
        assertEq(storageContract.getScore(fork, participant), 0);
    }

    function testFuzz_HistoricalScoreDoesNotChange(uint128 firstScore, uint128 nextScore) public {
        vm.prank(module);
        storageContract.updateScore(daoId, participant, firstScore);
        uint48 snapshotBlock = storageContract.clock();
        vm.roll(snapshotBlock + 1);
        vm.prank(module);
        storageContract.updateScore(daoId, participant, nextScore);
        assertEq(storageContract.getPastScore(daoId, participant, snapshotBlock), firstScore);
        assertEq(storageContract.getScore(daoId, participant), nextScore);
    }
}
