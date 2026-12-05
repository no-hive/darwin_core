// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";
import {DarwinCoreProtocol} from "../src/DarwinCoreProtocol.sol";

contract MockScoreModule {
    bool public shouldRevert;

    function setShouldRevert(bool value) external {
        shouldRevert = value;
    }

    function recordCreated(bytes8, address) external view {
        require(!shouldRevert, "Score update failed");
    }
}

contract DarwinCoreProtocolTest is Test {
    DarwinCoreProtocol internal protocol;
    MockScoreModule internal scoreModule;

    event RecordUpdated(
        address indexed owner,
        uint256 ticker,
        bytes8 indexed journalId,
        string indexed name,
        bool confidence,
        uint8 recordType,
        string IPFSLink,
        uint64 dateAndTime,
        int32 latitudeE6,
        int32 longitudeE6,
        uint16 quantity,
        uint8 method,
        bool verified
    );

    function setUp() public {
        protocol = new DarwinCoreProtocol();
        scoreModule = new MockScoreModule();
        address journalExecutor = makeAddr("setupExecutor");
        protocol.updateJournalExecutor(bytes8("bird"), journalExecutor);
        vm.prank(journalExecutor);
        protocol.updateJournalScoreModule(bytes8("bird"), address(scoreModule));
    }

    function test_ScoreModuleFailureRevertsRecordCreation() public {
        scoreModule.setShouldRevert(true);
        vm.expectRevert("Score update failed");
        _update();
        scoreModule.setShouldRevert(false);
        _expectRecord(address(this), 1);
        _update();
    }

    function test_OnlyJournalExecutorCanSetScoreModule() public {
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalScoreModule(bytes8("bird"), address(scoreModule));
    }

    function test_RecordCanBeCreatedWithoutScoreModule() public {
        protocol.updateRecord(bytes8("fish"), "Salmo salar", true, 2, "ipfs://record", 123456, 1, 2, 3, 4, false);
    }

    function test_ExecutorCanDisconnectScoreModule() public {
        vm.prank(makeAddr("setupExecutor"));
        protocol.updateJournalScoreModule(bytes8("bird"), address(0));
        scoreModule.setShouldRevert(true);
        _update();
        assertEq(protocol.journalScoreModule(bytes8("bird")), address(0));
    }

    function test_AdministratorInitializationEvent() public {
        vm.expectEmit(true, false, false, true);
        emit AdministratorInitialized(address(this));
        DarwinCoreProtocol deployed = new DarwinCoreProtocol();
        assertEq(deployed.administrator(), address(this));
    }

    function test_JournalManagementEvents() public {
        bytes8 journalId = bytes8("bird");
        address journalExecutor = makeAddr("journalExecutor");
        address verifier = makeAddr("verifier");

        vm.expectEmit(true, true, false, true, address(protocol));
        emit JournalExecutorUpdated(journalId, journalExecutor);
        protocol.updateJournalExecutor(journalId, journalExecutor);

        vm.expectEmit(true, true, false, true, address(protocol));
        emit JournalRoleUpdated(journalId, verifier, true);
        vm.prank(journalExecutor);
        protocol.updateJournalRoles(journalId, verifier, true);

        vm.expectEmit(true, true, false, true, address(protocol));
        emit JournalRoleUpdated(journalId, verifier, false);
        vm.prank(journalExecutor);
        protocol.updateJournalRoles(journalId, verifier, false);
    }

    function test_RecordEventAndPersonalTickers() public {
        address alice = makeAddr("alice");
        address bob = makeAddr("bob");

        _expectRecord(alice, 1);
        vm.prank(alice);
        _update();

        _expectRecord(alice, 2);
        vm.prank(alice);
        _update();

        _expectRecord(bob, 1);
        vm.prank(bob);
        _update();
    }

    function test_NewRecordCannotBeCreatedVerified() public {
        vm.expectRevert("New records cannot be verified");
        protocol.updateRecord(bytes8("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, true);
    }

    function test_UnknownRecordCannotBeVerifiedOrCancelled() public {
        vm.expectRevert("Record does not exist");
        protocol.verify(address(this), 1);
        vm.expectRevert("Record does not exist");
        protocol.cancelVerification(address(this), 1);
    }

    function test_OnlyJournalExecutorCanUpdateRoles() public {
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalRoles(bytes8("bird"), address(this), true);
    }

    function test_OnlyVerifierCanVerify() public {
        _update();
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    function test_VerificationAndCancellation() public {
        bytes8 journalId = bytes8("bird");
        address journalExecutor = makeAddr("journalExecutor");
        address verifier = makeAddr("verifier");
        address outsider = makeAddr("outsider");
        protocol.updateJournalExecutor(journalId, journalExecutor);
        vm.prank(journalExecutor);
        protocol.updateJournalRoles(journalId, verifier, true);
        _update();

        vm.expectEmit(true, true, true, true, address(protocol));
        emit RecordVerified(address(this), 1, journalId, verifier);
        vm.prank(verifier);
        protocol.verify(address(this), 1);

        vm.prank(verifier);
        vm.expectRevert("Record already verified");
        protocol.verify(address(this), 1);

        vm.prank(outsider);
        vm.expectRevert("Not the journal executor");
        protocol.cancelVerification(address(this), 1);
        vm.expectEmit(true, true, true, true, address(protocol));
        emit VerificationCancelled(address(this), 1, journalId);
        vm.prank(journalExecutor);
        protocol.cancelVerification(address(this), 1);
        vm.prank(journalExecutor);
        vm.expectRevert("Record is not verified");
        protocol.cancelVerification(address(this), 1);

        vm.prank(journalExecutor);
        protocol.updateJournalRoles(journalId, verifier, false);
        vm.prank(verifier);
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    function test_JournalExecutorAssignmentAndTransfer() public {
        bytes8 journalId = bytes8("bird");
        address journalExecutor = makeAddr("journalExecutor");
        address nextJournalExecutor = makeAddr("nextJournalExecutor");
        vm.prank(journalExecutor);
        vm.expectRevert("Not authorized");
        protocol.updateJournalExecutor(journalId, journalExecutor);
        vm.expectRevert("Invalid address");
        protocol.updateJournalExecutor(journalId, address(0));
        protocol.updateJournalExecutor(journalId, journalExecutor);
        vm.prank(journalExecutor);
        protocol.updateJournalExecutor(journalId, nextJournalExecutor);
        assertEq(protocol.journalExecutor(journalId), nextJournalExecutor);
        vm.prank(journalExecutor);
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalRoles(journalId, journalExecutor, true);
        vm.prank(nextJournalExecutor);
        protocol.updateJournalRoles(journalId, journalExecutor, true);
        assertTrue(protocol.journalRoles(journalId, journalExecutor));
        vm.prank(journalExecutor);
        vm.expectRevert("Not authorized");
        protocol.updateJournalExecutor(journalId, journalExecutor);
    }

    function test_ZeroAddressesAreRejected() public {
        bytes8 journalId = bytes8("bird");
        protocol.updateJournalExecutor(journalId, address(this));
        vm.expectRevert("Invalid address");
        protocol.updateJournalRoles(journalId, address(0), true);
        vm.expectRevert("Invalid address");
        protocol.verify(address(0), 1);
        vm.expectRevert("Invalid address");
        protocol.cancelVerification(address(0), 1);
    }

    function test_JournalIdsUseAllEightBytes() public {
        bytes8 firstJournal = 0x0123456789abcdef;
        bytes8 secondJournal = 0x0123456700000001;
        address firstExecutor = makeAddr("firstExecutor");
        address secondExecutor = makeAddr("secondExecutor");

        protocol.updateJournalExecutor(firstJournal, firstExecutor);
        protocol.updateJournalExecutor(secondJournal, secondExecutor);
        assertEq(protocol.journalExecutor(firstJournal), firstExecutor);
        assertEq(protocol.journalExecutor(secondJournal), secondExecutor);
    }

    function test_VerifierRoleIsScopedToJournal() public {
        address journalExecutor = makeAddr("journalExecutor");
        address verifier = makeAddr("verifier");
        protocol.updateJournalExecutor(bytes8("fish"), journalExecutor);
        vm.prank(journalExecutor);
        protocol.updateJournalRoles(bytes8("fish"), verifier, true);
        _update();
        vm.prank(verifier);
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    // forgefmt: disable-next-item
    event RecordVerified(
        address indexed owner,
        uint256 indexed ticker,
        bytes8 indexed journalId,
        address verifier
    );
    // forgefmt: disable-next-item
    event VerificationCancelled(
        address indexed owner,
        uint256 indexed ticker,
        bytes8 indexed journalId
    );
    // forgefmt: disable-next-item
    event AdministratorInitialized(
        address indexed administrator
    );
    // forgefmt: disable-next-item
    event JournalExecutorUpdated(
        bytes8 indexed journalId,
        address indexed journalExecutor
    );
    // forgefmt: disable-next-item
    event JournalRoleUpdated(
        bytes8 indexed journalId,
        address indexed verifier,
        bool allowed
    );

    function _expectRecord(address owner, uint256 ticker) internal {
        vm.expectEmit(true, true, true, true, address(protocol));
        emit RecordUpdated(
            owner, ticker, bytes8("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false
        );
    }

    function _update() internal {
        protocol.updateRecord(bytes8("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }
}
