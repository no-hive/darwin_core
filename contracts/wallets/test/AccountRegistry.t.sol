// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;
import {Test} from "forge-std/Test.sol";
import {AccountRegistry} from "../src/AccountRegistry.sol";

contract AccountRegistryTest is Test {
    AccountRegistry registry;
    address alice = address(1);
    address bob = address(2);

    function setUp() public {
        registry = new AccountRegistry();
    }

    function test_UniqueNamesAndTwoPartyTransfer() public {
        vm.prank(alice);
        registry.register("alice_1");
        vm.prank(bob);
        vm.expectRevert("Name taken");
        registry.register("alice_1");
        vm.prank(bob);
        vm.expectRevert("Not pending wallet");
        registry.acceptWalletChange("alice_1");
        vm.prank(alice);
        registry.requestWalletChange("alice_1", bob);
        vm.prank(bob);
        registry.acceptWalletChange("alice_1");
        (address owner, address pending) = registry.account("alice_1");
        assertEq(owner, bob);
        assertEq(pending, address(0));
        vm.prank(alice);
        vm.expectRevert("Not account wallet");
        registry.requestWalletChange("alice_1", alice);
        vm.prank(alice);
        registry.register("new_name");
    }

    function test_CancelledTransferAndOccupiedDestination() public {
        vm.startPrank(alice);
        registry.register("alice");
        registry.requestWalletChange("alice", bob);
        registry.cancelWalletChange("alice");
        vm.stopPrank();
        vm.prank(bob);
        vm.expectRevert("Not pending wallet");
        registry.acceptWalletChange("alice");
        vm.prank(alice);
        registry.requestWalletChange("alice", bob);
        vm.startPrank(bob);
        registry.register("bob");
        vm.expectRevert("Wallet already registered");
        registry.acceptWalletChange("alice");
        vm.stopPrank();
        assertEq(registry.ownerOf(keccak256("alice")), alice);
    }

    function test_RejectsInvalidAndDuplicateWallet() public {
        vm.prank(alice);
        vm.expectRevert("Invalid name");
        registry.register("Alice");
        vm.prank(alice);
        registry.register("alice");
        vm.prank(alice);
        vm.expectRevert("Wallet already registered");
        registry.register("alice2");
    }
}
