// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

contract DarwinCoreProtocol {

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

    // The core struct to keep the data organized.
    struct Record {

        // Owner
        address owner;

        // Journal
        bytes4 journalId;

        // Observation date and time
        uint64 dateAndTime;

        // Location # 1
        int32 latitudeE6;

        // Location # 2
        int32 longitudeE6;

        // Quantity
        uint16 quantity;

        // Record type;
        uint8 recordType;

        // Method
        uint8 method;

        // Identification confidence
        bool confidence;

        // Verification checkbox
        bool verified;

        // Scientific name
        string name;

        // Materials
        string IPFSLink;
    }

    // two mappings used to make tracked records personal.
    mapping(address => mapping(uint256 => Record)) records;
    mapping(address => uint256) personalTicker;

    // the function to create a new Record.
    function updateRecord(
        bytes4 journalId,
        string calldata name,
        bool confidence,
        uint8 recordType,
        string calldata IPFSLink,
        uint64 dateAndTime,
        int32 latitudeE6,
        int32 longitudeE6,
        uint16 quantity,
        uint8 method,
        bool verified
    ) external {
        uint256 ticker = ++personalTicker[msg.sender];

        records[msg.sender][ticker] = Record({
            owner: msg.sender,
            journalId: journalId,
            dateAndTime: dateAndTime,
            latitudeE6: latitudeE6,
            longitudeE6: longitudeE6,
            quantity: quantity,
            recordType: recordType,
            method: method,
            confidence: confidence,
            verified: verified,
            name: name,
            IPFSLink: IPFSLink
        });

        emit RecordUpdated(
            msg.sender,
            ticker,
            journalId,
            name,
            confidence,
            recordType,
            IPFSLink,
            dateAndTime,
            latitudeE6,
            longitudeE6,
            quantity,
            method,
            verified
        );
    }
}
