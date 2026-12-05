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
    address internal verifier = makeAddr("verifier");

    function setUp() public {
        protocol = new DarwinCoreProtocol();
        scoreStorage = new ScoreStorage();
        scoreModule = new DarwinScoreModule(address(protocol), address(scoreStorage));
        journalId = scoreStorage.createDao(address(this));
        scoreStorage.updateScoreModule(journalId, address(scoreModule), true);
        scoreModule.updateRecordRule(journalId, true, 1);
        protocol.updateJournalExecutor(journalId, address(this));
        protocol.updateJournalScoreModule(journalId, address(scoreModule));
        protocol.updateJournalRoles(journalId, verifier, true);
    }

    function test_RecordCreationUpdatesScoreAndVerificationDoesNot() public {
        _createRecord();
        _createRecord();
        assertEq(scoreStorage.getScore(journalId, author), 2);
        vm.prank(verifier);
        protocol.verify(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 2);
        protocol.cancelVerification(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 2);
        assertEq(scoreStorage.getScore(journalId, verifier), 0);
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
        protocol.updateJournalExecutor(otherDao, otherExecutor);
        vm.prank(otherExecutor);
        protocol.updateJournalScoreModule(otherDao, address(scoreModule));
        _createRecord();
        vm.prank(author);
        protocol.updateRecord(otherDao, "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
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
        vm.prank(verifier);
        protocol.verify(author, 1);
        assertEq(scoreStorage.getScore(journalId, author), 1);
    }

    function _createRecord() internal {
        vm.prank(author);
        protocol.updateRecord(journalId, "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }
}
