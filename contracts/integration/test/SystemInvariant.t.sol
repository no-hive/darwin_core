// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {SystemFixture} from "./SystemFixture.sol";
import {DarwinCoreProtocol} from "main-protocol/DarwinCoreProtocol.sol";

contract RecordHandler {
    DarwinCoreProtocol internal immutable protocol;
    bytes8 internal immutable journal;
    uint256 public recordsCreated;

    constructor(DarwinCoreProtocol protocol_, bytes8 journal_) {
        protocol = protocol_;
        journal = journal_;
    }

    function createRecord() external {
        protocol.updateRecord(journal, "Corvus corax", true, 1, "ipfs://record", 123, 10, 20, 1, 1, false);
        ++recordsCreated;
    }
}

contract SystemInvariantTest is SystemFixture {
    RecordHandler internal handler;
    bytes8 internal journal;

    function setUp() public override {
        super.setUp();
        journal = _createJournal(1);
        handler = new RecordHandler(protocol, journal);
        targetContract(address(handler));
    }

    function invariant_RecordCountMatchesScore() public view {
        assertEq(scoreStorage.getScore(journal, address(handler)), handler.recordsCreated());
    }
}
