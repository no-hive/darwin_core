// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Script} from "forge-std/Script.sol";
import {DarwinCoreProtocol} from "../src/DarwinCoreProtocol.sol";

contract DeployDarwinCoreProtocol is Script {
    function run() external returns (DarwinCoreProtocol protocol) {
        vm.startBroadcast();
        protocol = new DarwinCoreProtocol(vm.envAddress("DARWIN_ADMINISTRATOR"), vm.envAddress("SCORE_STORAGE_ADDRESS"));
        vm.stopBroadcast();
    }
}
