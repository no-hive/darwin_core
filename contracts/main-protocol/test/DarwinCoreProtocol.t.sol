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

    function _expectRecord(address owner, uint256 ticker) internal {
        vm.expectEmit(true, true, true, true, address(protocol));
        emit RecordUpdated(owner, ticker, bytes4("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }

    function _update() internal {
        protocol.updateRecord(bytes4("bird"), "Corvus corax", true, 2, "ipfs://record", 123456, -123, 456, 3, 4, false);
    }
}
