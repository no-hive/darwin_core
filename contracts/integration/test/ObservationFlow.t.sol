// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";
import {DarwinCoreProtocol} from "main-protocol/DarwinCoreProtocol.sol";
import {DarwinScoreModule} from "darwin-score-module/DarwinScoreModule.sol";
import {ScoreStorage} from "score-as-a-service/ScoreStorage.sol";

contract ObservationFlowTest is Test {
    DarwinCoreProtocol internal protocol;
    DarwinScoreModule internal scoreModule;
    ScoreStorage internal scoreStorage;
    bytes8 internal journalId;
    address internal author = makeAddr("author");

    function setUp() public {
        scoreStorage = new ScoreStorage();
        protocol = new DarwinCoreProtocol(address(this), address(scoreStorage));
        vm.warp(200000);
        scoreModule = new DarwinScoreModule(address(protocol), address(scoreStorage));
        journalId = scoreStorage.createDao(address(this));
        scoreStorage.updateScoreModule(journalId, address(scoreModule), true);
        scoreModule.updateRecordRule(journalId, true, 1);
        protocol.updateJournalScoreModule(journalId, address(scoreModule));
    }

    function test_RecordCreationUpdatesScoreAndVerificationDoesNot() public {
        _createRecord();
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 2);
        protocol.verify(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 2);
        protocol.cancelVerification(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 2);
        assertEq(scoreStorage.getScore(journalId, address(this)), 0);
    }

    function test_OnlyProtocolCanAwardScore() public {
        vm.expectRevert("Not Darwin Core Protocol");
        scoreModule.recordCreated(journalId, author);
    }

    function test_RuleChangesApplyOnlyToFutureRecords() public {
        _createRecord();
        scoreModule.updateRecordRule(journalId, true, 5);
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 6);
        scoreModule.updateRecordRule(journalId, false, 5);
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 6);
        scoreModule.updateRecordRule(journalId, true, 2);
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 8);
    }

    function test_DaoRulesAreIndependent() public {
        address otherExecutor = makeAddr("otherExecutor");
        bytes8 otherDao = scoreStorage.createDao(otherExecutor);
        vm.prank(otherExecutor);
        scoreStorage.updateScoreModule(otherDao, address(scoreModule), true);
        vm.prank(otherExecutor);
        scoreModule.updateRecordRule(otherDao, true, 7);
        vm.prank(otherExecutor);
        protocol.updateJournalScoreModule(otherDao, address(scoreModule));
        _createRecord();
        vm.prank(author);
        protocol.createRecord(otherDao, true, "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4);
        assertEq(scoreStorage.getScore(journalId, author), 1);
        assertEq(scoreStorage.getScore(otherDao, author), 7);
        vm.expectRevert("Not the DAO executor");
        scoreModule.updateRecordRule(otherDao, false, 0);
    }

    function test_StandaloneDaoDoesNotRequireDarwinModule() public {
        bytes8 independentDao = scoreStorage.createDao(address(this));
        assertEq(scoreStorage.getScore(independentDao, author), 0);
        address independentModule = makeAddr("independentModule");
        scoreStorage.updateScoreModule(independentDao, independentModule, true);
        vm.prank(independentModule);
        scoreStorage.updateScore(independentDao, author, 12);
        assertEq(scoreStorage.getScore(independentDao, author), 12);
    }

    function test_DisabledRuleWorksWithoutScoreAuthorization() public {
        scoreModule.updateRecordRule(journalId, false, 0);
        scoreStorage.updateScoreModule(journalId, address(scoreModule), false);
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 0);
    }

    function test_RuleAuthorityFollowsDaoExecutor() public {
        address nextExecutor = makeAddr("nextExecutor");
        scoreStorage.updateDaoExecutor(journalId, nextExecutor);
        vm.expectRevert("Not the DAO executor");
        scoreModule.updateRecordRule(journalId, true, 3);
        vm.prank(nextExecutor);
        scoreModule.updateRecordRule(journalId, true, 3);
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 3);
    }

    function test_EnabledRuleRequiresPositiveScore() public {
        vm.expectRevert("Invalid record score");
        scoreModule.updateRecordRule(journalId, true, 0);
    }

    function test_RevokedModuleRevertsRecordAndTicker() public {
        scoreStorage.updateScoreModule(journalId, address(scoreModule), false);
        vm.expectRevert("Not a score module");
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 0);
        scoreStorage.updateScoreModule(journalId, address(scoreModule), true);
        _createRecord();
        protocol.verify(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 1);
    }

    function test_ModuleReplacementKeepsAwardsAndOtherJournals() public {
        bytes8 other = scoreStorage.createDao(address(this));
        scoreStorage.updateScoreModule(other, address(scoreModule), true);
        scoreModule.updateRecordRule(other, true, 7);
        protocol.updateJournalScoreModule(other, address(scoreModule));
        _createRecord();
        DarwinScoreModule next = new DarwinScoreModule(address(protocol), address(scoreStorage));
        scoreStorage.updateScoreModule(journalId, address(next), true);
        next.updateRecordRule(journalId, true, 3);
        protocol.updateJournalScoreModule(journalId, address(next));
        _createRecord();
        protocol.updateJournalScoreModule(journalId, address(0));
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 4);
        vm.prank(author);
        protocol.createRecord(other, true, "Bird", true, 1, "", 0, 0, 0, 1, 1);
        assertEq(scoreStorage.getScore(other, author), 7);
    }

    function test_StorageSwitchUsesProtocolAdminAndPreservesRule() public {
        _createRecord();
        ScoreStorage next = new ScoreStorage();
        address executor = makeAddr("journal executor");
        scoreStorage.updateDaoExecutor(journalId, executor);
        assertEq(next.createDao(executor), journalId);
        vm.prank(executor);
        next.updateScoreModule(journalId, address(scoreModule), true);
        assertEq(scoreModule.administrator(), protocol.administrator());
        vm.expectRevert("Invalid Score Storage");
        scoreModule.updateScoreStorage(address(0));
        vm.expectRevert("Score Storage mismatch");
        scoreModule.updateScoreStorage(address(next));
        protocol.updateScoreStorage(address(next));
        vm.startPrank(executor);
        vm.expectRevert("Not administrator");
        scoreModule.updateScoreStorage(address(next));
        vm.expectRevert("Score Storage mismatch");
        scoreModule.updateRecordRule(journalId, true, 5);
        vm.stopPrank();
        vm.expectRevert("Score Storage mismatch");
        _createRecord();
        vm.expectEmit(true, true, false, true, address(scoreModule));
        emit DarwinScoreModule.ScoreStorageUpdated(address(scoreStorage), address(next));
        scoreModule.updateScoreStorage(address(next));
        assertEq(address(scoreModule.scoreStorage()), address(next));
        vm.expectRevert("Not the DAO executor");
        scoreModule.updateRecordRule(journalId, true, 5);
        _createRecord();
        assertEq(next.getScore(journalId, author), 1);
        assertEq(scoreStorage.getScore(journalId, author), 1);
        vm.prank(executor);
        protocol.verify(author, 2);
    }

    function _createRecord() internal {
        vm.prank(author);
        protocol.createRecord(journalId, true, "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4);
    }
}
