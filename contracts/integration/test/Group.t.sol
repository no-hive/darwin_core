// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;
import {SystemFixture} from "./SystemFixture.sol";
import {Group, GroupGovernor} from "../src/Group.sol";
import {AccountRegistry, DarwinAccount} from "wallets/AccountRegistry.sol";

contract GroupTest is SystemFixture {
    function test_RotationAndGovernance() public {
        AccountRegistry registry = new AccountRegistry();
        vm.prank(alice);
        registry.register("alice");
        vm.prank(bob);
        registry.register("bob");
        bytes32[] memory ids = new bytes32[](2);
        ids[0] = registry.walletAccount(alice);
        ids[1] = registry.walletAccount(bob);
        vm.prank(alice);
        uint256 beforeDeploy = gasleft();
        Group group = new Group(registry, scoreModule, "Birds", "Field notes", ids);
        emit log_named_uint("group deployment gas", beforeDeploy - gasleft());
        bytes8 id = group.daoId();
        assertEq(scoreStorage.getDaoExecutor(id), address(group.timelock()));
        assertFalse(group.timelock().hasRole(bytes32(0), address(group)));
        assertFalse(scoreStorage.scoreModules(id, address(group)));
        assertEq(scoreStorage.getScore(id, group.founders(0)), 1);
        assertEq(scoreStorage.getScore(id, group.founders(1)), 1);
        DarwinAccount account = DarwinAccount(group.founders(0));
        address next = makeAddr("next");
        vm.prank(alice);
        registry.requestWalletChange("alice", next);
        vm.prank(next);
        registry.acceptWalletChange("alice");
        GroupGovernor gov = GroupGovernor(payable(address(group.governor())));
        address[] memory targets = new address[](1);
        targets[0] = address(scoreModule);
        uint256[] memory values = new uint256[](1);
        bytes[] memory data = new bytes[](1);
        data[0] = abi.encodeCall(scoreModule.updateRecordRule, (id, true, 5));
        uint256 proposal = gov.propose(targets, values, data, "Change award");
        uint48 snapshot = uint48(gov.proposalSnapshot(proposal));
        vm.roll(uint256(snapshot) + 30000);
        _finalize(id, snapshot);
        gov.activate(proposal);
        assertEq(gov.proposalDeadline(proposal), block.number + 21600);
        bytes memory vote = abi.encodeWithSignature("castVote(uint256,uint8)", proposal, 1);
        vm.expectRevert("Not account wallet");
        vm.prank(alice);
        account.execute(address(gov), vote);
        vm.prank(next);
        uint256 beforeVote = gasleft();
        account.execute(address(gov), vote);
        emit log_named_uint("account vote gas", beforeVote - gasleft());
        vm.roll(gov.proposalDeadline(proposal) + 1);
        gov.queue(targets, values, data, keccak256("Change award"));
        vm.warp(block.timestamp + 1 days + 1);
        gov.execute(targets, values, data, keccak256("Change award"));
        vm.prank(next);
        account.execute(
            address(protocol), abi.encodeCall(protocol.createRecord, (id, true, "Bird", true, 1, "", 0, 0, 0, 1, 1))
        );
        assertEq(scoreStorage.getScore(id, address(account)), 6);
    }
}
