// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";
import {DarwinCoreProtocol} from "../src/DarwinCoreProtocol.sol";

contract MockStorage {
    mapping(bytes8 => address) public executors;

    function setExecutor(bytes8 id, address executor) external {
        executors[id] = executor;
    }

    function getDaoExecutor(bytes8 id) external view returns (address) {
        require(executors[id] != address(0), "Unknown DAO");
        return executors[id];
    }
}

contract MockModule {
    bool public fail;

    function setFail(bool value) external {
        fail = value;
    }

    function recordCreated(bytes8, address) external view {
        require(!fail, "Module failed");
    }
}

contract DarwinCoreProtocolTest is Test {
    DarwinCoreProtocol protocol;
    MockStorage store;
    bytes8 constant DAO = bytes8("bird");

    function setUp() public {
        vm.warp(200000);
        store = new MockStorage();
        store.setExecutor(DAO, address(this));
        protocol = new DarwinCoreProtocol(address(this), address(store));
    }

    function create(bool journal, bytes8 id, uint64 date, int32 lat, int32 lon) internal {
        protocol.createRecord(id, journal, "Bird", true, 1, "ipfs://bird", date, lat, lon, 1, 1);
    }

    function test_StandaloneAndUnknownDao() public {
        create(false, DAO, 0, 0, 0);
        vm.expectRevert("Not a journal record");
        protocol.verify(address(this), 1);
        vm.expectRevert("Not a journal record");
        protocol.cancelVerification(address(this), 1);
        vm.expectRevert("Unknown DAO");
        create(true, bytes8("unknown"), 0, 0, 0);
        create(true, DAO, 0, 0, 0);
        protocol.verify(address(this), 2);
    }

    function test_ExecutorRotation() public {
        create(true, DAO, 0, 0, 0);
        address next = makeAddr("next");
        store.setExecutor(DAO, next);
        vm.expectRevert("Not the journal executor");
        protocol.verify(address(this), 1);
        vm.prank(next);
        protocol.verify(address(this), 1);
        vm.prank(next);
        protocol.cancelVerification(address(this), 1);
    }

    function test_ModuleFailureAndDisconnect() public {
        MockModule module = new MockModule();
        protocol.updateJournalScoreModule(DAO, address(module));
        module.setFail(true);
        vm.expectRevert("Module failed");
        create(true, DAO, 0, 0, 0);
        protocol.updateJournalScoreModule(DAO, address(0));
        create(true, DAO, 0, 0, 0);
        protocol.verify(address(this), 1);
    }

    function test_Bounds() public {
        create(false, DAO, uint64(block.timestamp), -90_000_000, 180_000_000);
        create(false, DAO, 0, 90_000_000, -180_000_000);
        vm.expectRevert("Invalid latitude");
        create(false, DAO, 0, 90_000_001, 0);
        vm.expectRevert("Invalid latitude");
        create(false, DAO, 0, -90_000_001, 0);
        vm.expectRevert("Invalid longitude");
        create(false, DAO, 0, 0, 180_000_001);
        vm.expectRevert("Invalid longitude");
        create(false, DAO, 0, 0, -180_000_001);
        vm.expectRevert("Future observation");
        create(false, DAO, uint64(block.timestamp + 1), 0, 0);
    }

    function test_OnlyAdministratorChangesStorage() public {
        MockStorage next = new MockStorage();
        vm.prank(makeAddr("outsider"));
        vm.expectRevert("Not administrator");
        protocol.updateScoreStorage(address(next));
        vm.expectRevert("Invalid Score Storage");
        protocol.updateScoreStorage(address(0));
        protocol.updateScoreStorage(address(next));
        assertEq(address(protocol.scoreStorage()), address(next));
    }

    function test_IndependentTickersAndStandaloneIsolation() public {
        MockModule broken = new MockModule();
        broken.setFail(true);
        store.setExecutor(bytes8(0), address(this));
        protocol.updateJournalScoreModule(bytes8(0), address(broken));
        protocol.updateScoreStorage(address(broken));
        address other = makeAddr("other");
        for (uint256 i = 0; i < 3; i++) {
            address author = i == 2 ? other : address(this);
            vm.expectEmit(true, true, false, true, address(protocol));
            emit DarwinCoreProtocol.RecordUpdated(
                author, i == 1 ? 2 : 1, bytes8(0), false, "Bird", true, 1, "ipfs://bird", 0, 0, 0, 1, 1, false
            );
            vm.prank(author);
            create(false, i == 0 ? DAO : bytes8("other"), 0, 0, 0);
        }
        vm.expectRevert("Not a journal record");
        protocol.verify(other, 1);
        vm.expectRevert("Not a journal record");
        protocol.cancelVerification(other, 1);
    }

    function test_StorageChangeResolvesExistingRecord() public {
        create(true, DAO, 0, 0, 0);
        MockStorage replacement = new MockStorage();
        address executor = makeAddr("replacement");
        replacement.setExecutor(DAO, executor);
        vm.expectEmit(true, true, false, true, address(protocol));
        emit DarwinCoreProtocol.ScoreStorageUpdated(address(store), address(replacement));
        protocol.updateScoreStorage(address(replacement));
        vm.expectRevert("Not the journal executor");
        protocol.verify(address(this), 1);
        vm.expectRevert("Not the journal executor");
        protocol.updateJournalScoreModule(DAO, address(0));
        vm.startPrank(executor);
        vm.expectEmit(true, true, true, true, address(protocol));
        emit DarwinCoreProtocol.RecordVerified(address(this), 1, DAO, executor);
        protocol.verify(address(this), 1);
        vm.expectRevert("Record already verified");
        protocol.verify(address(this), 1);
        vm.stopPrank();
        vm.expectRevert("Not the journal executor");
        protocol.cancelVerification(address(this), 1);
        vm.startPrank(executor);
        vm.expectEmit(true, true, true, true, address(protocol));
        emit DarwinCoreProtocol.VerificationCancelled(address(this), 1, DAO);
        protocol.cancelVerification(address(this), 1);
        vm.expectRevert("Record is not verified");
        protocol.cancelVerification(address(this), 1);
        vm.stopPrank();
    }

    function test_InvalidAddressesAndMissingRecords() public {
        vm.expectRevert("Invalid address");
        new DarwinCoreProtocol(address(0), address(store));
        vm.expectRevert("Invalid Score Storage");
        new DarwinCoreProtocol(address(this), address(1));
        vm.expectRevert("Score module is not a contract");
        protocol.updateJournalScoreModule(DAO, address(1));
        vm.expectRevert("Record does not exist");
        protocol.verify(address(this), 1);
        vm.expectRevert("Record does not exist");
        protocol.cancelVerification(address(this), 1);
    }
}
