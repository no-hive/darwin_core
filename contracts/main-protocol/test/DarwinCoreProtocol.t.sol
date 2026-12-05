// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import {Test} from "forge-std/Test.sol";
import {DarwinCoreProtocol} from "../src/DarwinCoreProtocol.sol";

contract DarwinCoreProtocolTest is Test {
    DarwinCoreProtocol internal protocol;

    event RecordUpdated(
        address indexed owner,
        uint256 ticker,
        bytes4 indexed journalId,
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
        protocol.updateRecord(bytes4("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, true);
    }

    function test_UnknownRecordCannotBeVerifiedOrCancelled() public {
        vm.expectRevert("Record does not exist");
        protocol.verify(address(this), 1);
        vm.expectRevert("Record does not exist");
        protocol.cancelVerification(address(this), 1);
    }

    function test_OnlyExecutorCanUpdateRoles() public {
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalRoles(bytes4("bird"), address(this), true);
    }

    function test_OnlyVerifierCanVerify() public {
        _update();
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    function test_VerificationAndCancellation() public {
        bytes4 journalId = bytes4("bird");
        address executor = makeAddr("executor");
        address verifier = makeAddr("verifier");
        address outsider = makeAddr("outsider");
        protocol.updateJournalExecutor(journalId, executor);
        vm.prank(executor);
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
        vm.prank(executor);
        protocol.cancelVerification(address(this), 1);
        vm.prank(executor);
        vm.expectRevert("Record is not verified");
        protocol.cancelVerification(address(this), 1);

        vm.prank(executor);
        protocol.updateJournalRoles(journalId, verifier, false);
        vm.prank(verifier);
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    function test_ExecutorAssignmentAndTransfer() public {
        bytes4 journalId = bytes4("bird");
        address executor = makeAddr("executor");
        address nextExecutor = makeAddr("nextExecutor");
        vm.prank(executor);
        vm.expectRevert("Not authorized");
        protocol.updateJournalExecutor(journalId, executor);
        vm.expectRevert("Invalid executor");
        protocol.updateJournalExecutor(journalId, address(0));
        protocol.updateJournalExecutor(journalId, executor);
        vm.prank(executor);
        protocol.updateJournalExecutor(journalId, nextExecutor);
        assertEq(protocol.journalExecutor(journalId), nextExecutor);
        vm.prank(executor);
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalRoles(journalId, executor, true);
        vm.prank(nextExecutor);
        protocol.updateJournalRoles(journalId, executor, true);
        assertTrue(protocol.journalRoles(journalId, executor));
    }

    function test_VerifierRoleIsScopedToJournal() public {
        address executor = makeAddr("executor");
        address verifier = makeAddr("verifier");
        protocol.updateJournalExecutor(bytes4("fish"), executor);
        vm.prank(executor);
        protocol.updateJournalRoles(bytes4("fish"), verifier, true);
        _update();
        vm.prank(verifier);
        vm.expectRevert("Not a verifier");
        protocol.verify(address(this), 1);
    }

    event RecordVerified(address indexed owner, uint256 indexed ticker, bytes4 indexed journalId, address verifier);
    event VerificationCancelled(address indexed owner, uint256 indexed ticker, bytes4 indexed journalId);

    function _expectRecord(address owner, uint256 ticker) internal {
        vm.expectEmit(true, true, true, true, address(protocol));
        emit RecordUpdated(owner, ticker, bytes4("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }

    function _update() internal {
        protocol.updateRecord(bytes4("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }
}
