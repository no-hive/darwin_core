// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

contract DarwinCoreProtocol {
    ///////////////////////////////////////////
    // EVENTS
    ///////////////////////////////////////////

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

    // forgefmt: disable-next-item
    event RecordVerified(
        address indexed owner,
        uint256 indexed ticker,
        bytes4 indexed journalId,
        address verifier
    );
    // forgefmt: disable-next-item
    event VerificationCancelled(
        address indexed owner,
        uint256 indexed ticker,
        bytes4 indexed journalId
    );
    // forgefmt: disable-next-item
    event JournalRoleUpdated(
        bytes4 indexed journalId,
        address indexed verifier,
        bool allowed
    );
    // forgefmt: disable-next-item
    event JournalExecutorUpdated(
        bytes4 indexed journalId,
        address indexed journalExecutor
    );
    // forgefmt: disable-next-item
    event AdministratorInitialized(
        address indexed administrator
    );

    ///////////////////////////////////////////
    // RECORDS STORAGE
    ///////////////////////////////////////////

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

    ///////////////////////////////////////////
    // ROLES STORAGE
    ///////////////////////////////////////////

    // The administrator is the main Darwin Core Protocol DAO contract.
    // The DAO contract must deploy this contract to become administrator.
    address public immutable administrator;

    // The journal executor is the DAO contract of the specific journal.
    mapping(bytes4 => address) public journalExecutor;

    // Each journal has its own list of verifiers.
    mapping(bytes4 => mapping(address => bool)) public journalRoles;

    ///////////////////////////////////////////
    // CONSTRUCTOR
    ///////////////////////////////////////////

    constructor() {
        administrator = msg.sender;
        emit AdministratorInitialized(msg.sender);
    }

    ///////////////////////////////////////////
    // MAIN FUNCTIONS
    ///////////////////////////////////////////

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
        require(!verified, "New records cannot be verified");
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

    // Verify a record if the caller has the journal role.
    function verify(address owner, uint256 ticker) external validAddress(owner) existingRecord(owner, ticker) {
        Record storage record = records[owner][ticker];
        require(journalRoles[record.journalId][msg.sender], "Not a verifier");
        require(!record.verified, "Record already verified");
        record.verified = true;
        emit RecordVerified(owner, ticker, record.journalId, msg.sender);
    }

    ///////////////////////////////////////////
    // SERVICE FUNCTIONS
    ///////////////////////////////////////////

    // Update the journal roles through its journal executor.
    function updateJournalRoles(bytes4 journalId, address verifier, bool allowed)
        external
        validAddress(verifier)
        onlyJournalExecutor(journalId)
    {
        journalRoles[journalId][verifier] = allowed;
        emit JournalRoleUpdated(journalId, verifier, allowed);
    }

    // Assign or update the journal executor.
    function updateJournalExecutor(bytes4 journalId, address newJournalExecutor)
        external
        validAddress(newJournalExecutor)
    {
        require(msg.sender == administrator || msg.sender == journalExecutor[journalId], "Not authorized");
        journalExecutor[journalId] = newJournalExecutor;
        emit JournalExecutorUpdated(journalId, newJournalExecutor);
    }

    // Cancel verification through the journal executor.
    function cancelVerification(address owner, uint256 ticker)
        external
        validAddress(owner)
        existingRecord(owner, ticker)
        onlyJournalExecutor(records[owner][ticker].journalId)
    {
        Record storage record = records[owner][ticker];
        require(record.verified, "Record is not verified");
        record.verified = false;
        emit VerificationCancelled(owner, ticker, record.journalId);
    }

    ///////////////////////////////////////////
    // MODIFIERS
    ///////////////////////////////////////////

    modifier validAddress(address account) {
        require(account != address(0), "Invalid address");
        _;
    }

    modifier existingRecord(address owner, uint256 ticker) {
        require(records[owner][ticker].owner != address(0), "Record does not exist");
        _;
    }

    modifier onlyJournalExecutor(bytes4 journalId) {
        require(msg.sender == journalExecutor[journalId], "Not the journal executor");
        _;
    }
}
