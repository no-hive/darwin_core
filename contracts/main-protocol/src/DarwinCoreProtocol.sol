// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

interface IDarwinScoreModule {
    function recordCreated(bytes8 journalId, address owner) external;
}

interface IScoreStorage {
    function getDaoExecutor(bytes8 daoId) external view returns (address);
}

contract DarwinCoreProtocol {
    ///////////////////////////////////////////
    // EVENTS
    ///////////////////////////////////////////

    /// @notice Creates a new personal ticker; despite its name this is not an edit event.
    event RecordUpdated(
        address indexed owner,
        uint256 ticker,
        bytes8 indexed journalId,
        bool journalEnabled,
        string name,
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
    event ScoreStorageUpdated(address indexed previousStorage, address indexed newStorage);
    // forgefmt: disable-next-item
    event JournalScoreModuleUpdated(
        bytes8 indexed journalId,
        address indexed scoreModule
    );

    ///////////////////////////////////////////
    // RECORDS STORAGE
    ///////////////////////////////////////////

    // Stored observation. ABI field names remain stable for indexers and existing clients.
    struct Record {
        // Owner
        address owner;

        // Journal
        bytes8 journalId;
        bool journalEnabled;

        // Unix seconds UTC, no later than the creation block timestamp.
        uint64 dateAndTime;

        // WGS 84 latitude in millionths of a degree, [-90_000_000, 90_000_000].
        int32 latitudeE6;

        // WGS 84 longitude in millionths of a degree, [-180_000_000, 180_000_000].
        int32 longitudeE6;

        // Observer-supplied quantity; zero is accepted.
        uint16 quantity;

        // Raw uint8 record type; no Darwin Core basisOfRecord enum is enforced.
        uint8 recordType;

        // Raw observer-supplied method code; no vocabulary is enforced.
        uint8 method;

        // Observer-supplied identification confidence; not scientific peer review.
        bool confidence;

        // Journal executor status; standalone observations remain unverified.
        bool verified;

        // Scientific name
        string name;

        // Untrusted evidence reference. No CID syntax or content validation is performed.
        string IPFSLink;
    }

    // Observation identity is (registry deployment, author, personal ticker).
    mapping(address => mapping(uint256 => Record)) records;
    mapping(address => uint256) personalTicker;

    ///////////////////////////////////////////
    // ROLES STORAGE
    ///////////////////////////////////////////

    address public immutable administrator;
    IScoreStorage public scoreStorage;

    // Each journal uses its own score module.
    mapping(bytes8 => address) public journalScoreModule;

    ///////////////////////////////////////////
    // CONSTRUCTOR
    ///////////////////////////////////////////

    constructor(address admin, address storageAddress) validAddress(admin) {
        require(storageAddress.code.length != 0, "Invalid Score Storage");
        administrator = admin;
        scoreStorage = IScoreStorage(storageAddress);
        emit AdministratorInitialized(admin);
        emit ScoreStorageUpdated(address(0), storageAddress);
    }

    function updateScoreStorage(address storageAddress) external {
        require(msg.sender == administrator, "Not administrator");
        require(storageAddress.code.length != 0, "Invalid Score Storage");
        address previous = address(scoreStorage);
        scoreStorage = IScoreStorage(storageAddress);
        emit ScoreStorageUpdated(previous, storageAddress);
    }

    ///////////////////////////////////////////
    // MAIN FUNCTIONS
    ///////////////////////////////////////////

    /// @notice Create an unverified observation. Standalone observations ignore journalId.
    /// @param dateAndTime Unix seconds UTC through the current block timestamp.
    /// @param latitudeE6 WGS 84 latitude in millionths of a degree.
    /// @param longitudeE6 WGS 84 longitude in millionths of a degree.
    function createRecord(
        bytes8 journalId,
        bool journalEnabled,
        string calldata name,
        bool confidence,
        uint8 recordType,
        string calldata IPFSLink,
        uint64 dateAndTime,
        int32 latitudeE6,
        int32 longitudeE6,
        uint16 quantity,
        uint8 method
    ) external {
        require(latitudeE6 >= -90_000_000 && latitudeE6 <= 90_000_000, "Invalid latitude");
        require(longitudeE6 >= -180_000_000 && longitudeE6 <= 180_000_000, "Invalid longitude");
        require(dateAndTime <= block.timestamp, "Future observation");
        if (journalEnabled) {
            require(scoreStorage.getDaoExecutor(journalId) != address(0), "Invalid DAO executor");
        } else {
            journalId = bytes8(0);
        }
        address scoreModule = journalEnabled ? journalScoreModule[journalId] : address(0);
        uint256 ticker = ++personalTicker[msg.sender];

        records[msg.sender][ticker] = Record({
            owner: msg.sender,
            journalId: journalId,
            journalEnabled: journalEnabled,
            dateAndTime: dateAndTime,
            latitudeE6: latitudeE6,
            longitudeE6: longitudeE6,
            quantity: quantity,
            recordType: recordType,
            method: method,
            confidence: confidence,
            verified: false,
            name: name,
            IPFSLink: IPFSLink
        });

        emit RecordUpdated(
            msg.sender,
            ticker,
            journalId,
            journalEnabled,
            name,
            confidence,
            recordType,
            IPFSLink,
            dateAndTime,
            latitudeE6,
            longitudeE6,
            quantity,
            method,
            false
        );

        if (scoreModule != address(0)) {
            IDarwinScoreModule(scoreModule).recordCreated(journalId, msg.sender);
        }
    }

    // Authority follows executor rotation in Score Storage.
    function verify(address owner, uint256 ticker) external validAddress(owner) existingRecord(owner, ticker) {
        Record storage record = records[owner][ticker];
        require(record.journalEnabled, "Not a journal record");
        require(msg.sender == scoreStorage.getDaoExecutor(record.journalId), "Not the journal executor");
        require(!record.verified, "Record already verified");
        record.verified = true;
        emit RecordVerified(owner, ticker, record.journalId, msg.sender);
    }

    ///////////////////////////////////////////
    // SERVICE FUNCTIONS
    ///////////////////////////////////////////

    // Assign the journal score module.
    function updateJournalScoreModule(bytes8 journalId, address scoreModule) external onlyJournalExecutor(journalId) {
        require(scoreModule == address(0) || scoreModule.code.length != 0, "Score module is not a contract");
        journalScoreModule[journalId] = scoreModule;
        emit JournalScoreModuleUpdated(journalId, scoreModule);
    }

    // Cancel verification through the journal executor.
    function cancelVerification(address owner, uint256 ticker)
        external
        validAddress(owner)
        existingRecord(owner, ticker)
    {
        Record storage record = records[owner][ticker];
        require(record.journalEnabled, "Not a journal record");
        require(msg.sender == scoreStorage.getDaoExecutor(record.journalId), "Not the journal executor");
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

    modifier onlyJournalExecutor(bytes8 journalId) {
        require(msg.sender == scoreStorage.getDaoExecutor(journalId), "Not the journal executor");
        _;
    }
}
