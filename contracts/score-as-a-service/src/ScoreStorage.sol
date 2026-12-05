// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

/*
                     .-~~~~~~~~~-.
                   .-'  .  .  .    `-.
                 .'  .   .   .   .    `.
                /_____._____._____._____\
                  `\ \ \ \ | / / / / /'
                    `\_\_\_|_/_/_/'
                          | |
                          | |
                    .-~~~~~~~~~-.          .-~~~~~~~~-.
         .-~~~~-. .' .  .  .  .  `.      .' .  .  .   `.
       .' .  .  \/_________________\    /_______________\
      /__________\ \ \ \ | / / / /       `\ \ \|/ / / /'
       `\_\|/_/'   `\_\_\|_/_/_/'          `\_\|_/_/'
          | |           | | |                  | |
          | |           | | |                  | |
          | |           | | |                  | |
          | |          / /| |                  | |
          | |         / / | |                  | |
         / /         / /  | |                 / /
        / /         / /   | |                / /
    ___/ /_________/ /____|_|_______________/ /____
  _/____/____  ___/_/_____  _____________/_/_____\_
 /___/___/___\/____/______/___/____/____/____/____\
*/

contract ScoreStorage {
    ///////////////////////////////////////////
    // EVENTS
    ///////////////////////////////////////////

    // forgefmt: disable-next-item
    event DaoCreated(
        bytes8 indexed daoId,
        address indexed daoExecutor
    );
    // forgefmt: disable-next-item
    event DaoExecutorUpdated(
        bytes8 indexed daoId,
        address indexed daoExecutor
    );
    // forgefmt: disable-next-item
    event ScoreModuleUpdated(
        bytes8 indexed daoId,
        address indexed module,
        bool allowed
    );
    // forgefmt: disable-next-item
    event ScoreUpdated(
        bytes8 indexed daoId,
        address indexed module,
        address indexed participant,
        uint256 oldScore,
        uint256 newScore
    );
    // forgefmt: disable-next-item
    event ConnectionUpdated(
        bytes8 indexed daoId,
        bytes8 indexed sourceDaoId,
        uint256 weight,
        bool active
    );
    // forgefmt: disable-next-item
    event TotalScoreSnapshotStarted(
        bytes8 indexed daoId,
        uint48 indexed timepoint,
        uint256 participantCount
    );
    // forgefmt: disable-next-item
    event TotalScoreSnapshotProgress(
        bytes8 indexed daoId,
        uint48 indexed timepoint,
        uint256 processed
    );
    // forgefmt: disable-next-item
    event TotalScoreSnapshotFinalized(
        bytes8 indexed daoId,
        uint48 indexed timepoint,
        uint256 totalScore
    );
    // forgefmt: disable-next-item
    event DaoForked(
        bytes8 indexed daoId,
        bytes8 indexed parentDaoId,
        uint48 indexed timepoint
    );
    // forgefmt: disable-next-item
    event DelegateChanged(
        bytes8 indexed daoId,
        address indexed participant,
        address indexed previousDelegate,
        address newDelegate
    );

    ///////////////////////////////////////////
    // DAO STORAGE
    ///////////////////////////////////////////

    struct Dao {
        address daoExecutor;
        bytes8 parentDaoId;
        uint48 forkTimepoint;
        uint48 createdAt;
        uint8 forkDepth;
        bool exists;
    }

    struct ConnectionInput {
        bytes8 sourceDaoId;
        uint256 weight;
    }

    struct Connection {
        bytes8 sourceDaoId;
        Checkpoint[] weights;
        Checkpoint[] baselines;
    }

    uint256 public constant WEIGHT_SCALE = 1e18;
    uint256 public constant MAX_CONNECTIONS = 8;
    uint256 public constant MAX_DEPTH = 3;
    uint256 public constant MAX_FORK_DEPTH = 3;

    mapping(bytes8 => Dao) public daos;
    uint64 private daoCount;
    mapping(bytes8 => mapping(address => bool)) public scoreModules;
    mapping(bytes8 => Connection[]) private connections;
    mapping(bytes8 => mapping(bytes8 => uint256)) private connectionIndexes;

    ///////////////////////////////////////////
    // SCORE STORAGE
    ///////////////////////////////////////////

    struct Checkpoint {
        uint48 blockNumber;
        uint256 value;
    }

    mapping(bytes8 => mapping(address => mapping(address => uint256))) public moduleScores;
    mapping(bytes8 => mapping(address => Checkpoint[])) private localScores;
    mapping(bytes8 => mapping(address => Checkpoint[])) private delegationHistory;
    address[] private participants;
    mapping(address => bool) private participantExists;
    Checkpoint[] private participantCounts;

    struct TotalScoreSnapshot {
        uint256 participantCount;
        uint256 processed;
        uint256 totalScore;
        bool started;
        bool finalized;
    }

    mapping(bytes8 => mapping(uint48 => TotalScoreSnapshot)) public totalScoreSnapshots;
    mapping(bytes8 => mapping(uint48 => mapping(address => uint256))) private snapshotVotes;

    ///////////////////////////////////////////
    // MAIN FUNCTIONS
    ///////////////////////////////////////////

    // Create an independent DAO.
    function createDao(address daoExecutor) external validAddress(daoExecutor) returns (bytes8 daoId) {
        daoId = _createDao(daoExecutor, bytes8(0), 0, 0);
    }

    // Fork an existing DAO from a finalized historical snapshot.
    function forkDao(bytes8 parentDaoId, uint48 timepoint, address daoExecutor, ConnectionInput[] calldata sources)
        external
        existingDao(parentDaoId)
        validAddress(daoExecutor)
        returns (bytes8 daoId)
    {
        require(timepoint < clock(), "Snapshot is not in the past");
        require(totalScoreSnapshots[parentDaoId][timepoint].finalized, "Snapshot not finalized");
        uint8 depth = daos[parentDaoId].forkDepth + 1;
        require(depth <= MAX_FORK_DEPTH, "Fork depth exceeded");
        daoId = _createDao(daoExecutor, parentDaoId, timepoint, depth);
        require(sources.length <= MAX_CONNECTIONS, "Too many connections");
        for (uint256 i; i < sources.length; ++i) {
            require(connectionIndexes[daoId][sources[i].sourceDaoId] == 0, "Duplicate connection");
            _updateConnection(daoId, sources[i].sourceDaoId, sources[i].weight, true);
        }
        emit DaoForked(daoId, parentDaoId, timepoint);
    }

    // Update the caller's contribution to a participant's score.
    function updateScore(bytes8 daoId, address participant, uint256 newScore)
        external
        existingDao(daoId)
        validAddress(participant)
    {
        require(scoreModules[daoId][msg.sender], "Not a score module");
        if (!participantExists[participant]) {
            participantExists[participant] = true;
            participants.push(participant);
            _writeCheckpoint(participantCounts, participants.length);
        }
        uint256 oldScore = moduleScores[daoId][msg.sender][participant];
        moduleScores[daoId][msg.sender][participant] = newScore;
        uint256 currentScore = _latest(localScores[daoId][participant]);
        _writeCheckpoint(localScores[daoId][participant], currentScore - oldScore + newScore);
        emit ScoreUpdated(daoId, msg.sender, participant, oldScore, newScore);
    }

    // Delegate the caller's score in this DAO.
    function delegate(bytes8 daoId, address delegatee) external existingDao(daoId) validAddress(delegatee) {
        address previousDelegate = _delegateAt(daoId, msg.sender, clock());
        _writeCheckpoint(delegationHistory[daoId][msg.sender], uint256(uint160(delegatee)));
        emit DelegateChanged(daoId, msg.sender, previousDelegate, delegatee);
    }

    ///////////////////////////////////////////
    // SERVICE FUNCTIONS
    ///////////////////////////////////////////

    // Update the DAO executor.
    function updateDaoExecutor(bytes8 daoId, address newDaoExecutor)
        external
        existingDao(daoId)
        onlyDaoExecutor(daoId)
        validAddress(newDaoExecutor)
    {
        daos[daoId].daoExecutor = newDaoExecutor;
        emit DaoExecutorUpdated(daoId, newDaoExecutor);
    }

    // Update the modules allowed to manage their own score contributions.
    function updateScoreModule(bytes8 daoId, address module, bool allowed)
        external
        existingDao(daoId)
        onlyDaoExecutor(daoId)
        validAddress(module)
    {
        scoreModules[daoId][module] = allowed;
        emit ScoreModuleUpdated(daoId, module, allowed);
    }

    // Update a recognized source DAO and its weight.
    function updateConnection(bytes8 daoId, bytes8 sourceDaoId, uint256 weight, bool active)
        external
        existingDao(daoId)
        onlyDaoExecutor(daoId)
    {
        _updateConnection(daoId, sourceDaoId, weight, active);
    }

    function getScore(bytes8 daoId, address participant) external view existingDao(daoId) returns (uint256) {
        bytes8[4] memory path;
        return _score(daoId, participant, clock(), path, 0);
    }

    function getDaoExecutor(bytes8 daoId) external view existingDao(daoId) returns (address) {
        return daos[daoId].daoExecutor;
    }

    function delegates(bytes8 daoId, address participant)
        external
        view
        existingDao(daoId)
        validAddress(participant)
        returns (address)
    {
        return _delegateAt(daoId, participant, clock());
    }

    function getConnectionCount(bytes8 daoId) external view existingDao(daoId) returns (uint256) {
        return connections[daoId].length;
    }

    function getConnection(bytes8 daoId, uint256 index)
        external
        view
        existingDao(daoId)
        returns (bytes8 sourceDaoId, uint256 weight, bool active)
    {
        Connection storage connection = connections[daoId][index];
        weight = _latest(connection.weights);
        return (connection.sourceDaoId, weight, weight != 0);
    }

    function getPastScore(bytes8 daoId, address participant, uint256 timepoint)
        external
        view
        existingDao(daoId)
        returns (uint256)
    {
        require(timepoint < clock(), "Snapshot is not in the past");
        bytes8[4] memory path;
        return _score(daoId, participant, uint48(timepoint), path, 0);
    }

    // Start and process the total score snapshot in batches.
    function startTotalScoreSnapshot(bytes8 daoId, uint48 timepoint) external existingDao(daoId) {
        require(timepoint < clock(), "Snapshot is not in the past");
        require(timepoint >= daos[daoId].createdAt, "DAO did not exist");
        TotalScoreSnapshot storage snapshot = totalScoreSnapshots[daoId][timepoint];
        require(!snapshot.started, "Snapshot already started");
        snapshot.started = true;
        snapshot.participantCount = _at(participantCounts, timepoint);
        emit TotalScoreSnapshotStarted(daoId, timepoint, snapshot.participantCount);
        if (snapshot.participantCount == 0) {
            snapshot.finalized = true;
            emit TotalScoreSnapshotFinalized(daoId, timepoint, 0);
        }
    }

    function processTotalScoreSnapshot(bytes8 daoId, uint48 timepoint, uint256 maxParticipants)
        external
        existingDao(daoId)
    {
        TotalScoreSnapshot storage snapshot = totalScoreSnapshots[daoId][timepoint];
        require(snapshot.started && !snapshot.finalized, "Snapshot not active");
        require(maxParticipants != 0, "Invalid batch size");
        uint256 remaining = snapshot.participantCount - snapshot.processed;
        uint256 end = snapshot.processed + (maxParticipants < remaining ? maxParticipants : remaining);
        for (uint256 i = snapshot.processed; i < end; ++i) {
            bytes8[4] memory path;
            address participant = participants[i];
            uint256 score = _score(daoId, participant, timepoint, path, 0);
            snapshotVotes[daoId][timepoint][_delegateAt(daoId, participant, timepoint)] += score;
            snapshot.totalScore += score;
        }
        snapshot.processed = end;
        emit TotalScoreSnapshotProgress(daoId, timepoint, end);
        if (end == snapshot.participantCount) {
            snapshot.finalized = true;
            emit TotalScoreSnapshotFinalized(daoId, timepoint, snapshot.totalScore);
        }
    }

    function getPastTotalScore(bytes8 daoId, uint256 timepoint) external view existingDao(daoId) returns (uint256) {
        require(timepoint < clock(), "Snapshot is not in the past");
        TotalScoreSnapshot storage snapshot = totalScoreSnapshots[daoId][uint48(timepoint)];
        require(snapshot.finalized, "Snapshot not finalized");
        return snapshot.totalScore;
    }

    function getPastVotes(bytes8 daoId, address voter, uint256 timepoint)
        external
        view
        existingDao(daoId)
        returns (uint256)
    {
        require(timepoint < clock(), "Snapshot is not in the past");
        require(totalScoreSnapshots[daoId][uint48(timepoint)].finalized, "Snapshot not finalized");
        return snapshotVotes[daoId][uint48(timepoint)][voter];
    }

    // Use block numbers for historical checkpoints.
    function clock() public view returns (uint48) {
        require(block.number <= type(uint48).max, "Block number overflow");
        return uint48(block.number);
    }

    function CLOCK_MODE() external pure returns (string memory) {
        return "mode=blocknumber&from=default";
    }

    ///////////////////////////////////////////
    // INTERNAL FUNCTIONS
    ///////////////////////////////////////////

    function _createDao(address daoExecutor, bytes8 parentDaoId, uint48 timepoint, uint8 forkDepth)
        internal
        returns (bytes8 daoId)
    {
        daoId = bytes8(++daoCount);
        daos[daoId] = Dao(daoExecutor, parentDaoId, timepoint, clock(), forkDepth, true);
        emit DaoCreated(daoId, daoExecutor);
    }

    function _delegateAt(bytes8 daoId, address participant, uint48 timepoint) internal view returns (address) {
        address delegatee = address(uint160(_at(delegationHistory[daoId][participant], timepoint)));
        return delegatee == address(0) ? participant : delegatee;
    }

    function _updateConnection(bytes8 daoId, bytes8 sourceDaoId, uint256 weight, bool active) internal {
        require(daos[sourceDaoId].exists, "Source DAO does not exist");
        require(daoId != sourceDaoId, "Cannot recognize itself");
        require(weight <= WEIGHT_SCALE && (!active || weight != 0), "Invalid weight");
        uint256 index = connectionIndexes[daoId][sourceDaoId];
        if (index == 0) {
            require(active, "Connection does not exist");
            require(connections[daoId].length < MAX_CONNECTIONS, "Too many connections");
            connections[daoId].push();
            index = connections[daoId].length;
            connectionIndexes[daoId][sourceDaoId] = index;
            connections[daoId][index - 1].sourceDaoId = sourceDaoId;
        }
        Connection storage connection = connections[daoId][index - 1];
        _writeCheckpoint(connection.weights, active ? weight : 0);
        _writeCheckpoint(connection.baselines, daos[daoId].parentDaoId == bytes8(0) ? 0 : clock());
        emit ConnectionUpdated(daoId, sourceDaoId, weight, active);
    }

    function _score(bytes8 daoId, address participant, uint48 timepoint, bytes8[4] memory path, uint256 depth)
        internal
        view
        returns (uint256)
    {
        Dao storage dao = daos[daoId];
        if (timepoint < dao.createdAt) return 0;
        uint256 positive = _at(localScores[daoId][participant], timepoint);
        uint256 negative;
        if (dao.parentDaoId != bytes8(0)) {
            bytes8[4] memory parentPath;
            positive += _score(dao.parentDaoId, participant, dao.forkTimepoint, parentPath, 0);
        }
        if (depth == MAX_DEPTH) return positive;
        path[depth] = daoId;
        Connection[] storage daoConnections = connections[daoId];
        for (uint256 i; i < daoConnections.length; ++i) {
            Connection storage connection = daoConnections[i];
            uint256 weight = _at(connection.weights, timepoint);
            if (weight == 0 || _inPath(path, depth, connection.sourceDaoId)) continue;
            uint256 current = _weighted(_score(connection.sourceDaoId, participant, timepoint, path, depth + 1), weight);
            if (dao.parentDaoId == bytes8(0)) {
                positive += current;
            } else {
                uint48 baseline = uint48(_at(connection.baselines, timepoint));
                uint256 initial =
                    _weighted(_score(connection.sourceDaoId, participant, baseline, path, depth + 1), weight);
                if (current >= initial) positive += current - initial;
                else negative += initial - current;
            }
        }
        path[depth] = bytes8(0);
        return positive > negative ? positive - negative : 0;
    }

    function _inPath(bytes8[4] memory path, uint256 depth, bytes8 daoId) internal pure returns (bool) {
        for (uint256 i; i <= depth; ++i) if (path[i] == daoId) return true;
        return false;
    }

    function _weighted(uint256 score, uint256 weight) internal pure returns (uint256) {
        return (score / WEIGHT_SCALE) * weight + ((score % WEIGHT_SCALE) * weight) / WEIGHT_SCALE;
    }

    function _writeCheckpoint(Checkpoint[] storage checkpoints, uint256 value) internal {
        uint48 blockNumber = clock();
        uint256 length = checkpoints.length;
        if (length != 0 && checkpoints[length - 1].blockNumber == blockNumber) {
            checkpoints[length - 1].value = value;
        } else {
            checkpoints.push(Checkpoint({blockNumber: blockNumber, value: value}));
        }
    }

    function _latest(Checkpoint[] storage checkpoints) internal view returns (uint256) {
        uint256 length = checkpoints.length;
        return length == 0 ? 0 : checkpoints[length - 1].value;
    }

    function _at(Checkpoint[] storage checkpoints, uint48 timepoint) internal view returns (uint256) {
        uint256 low;
        uint256 high = checkpoints.length;
        while (low < high) {
            uint256 mid = (low + high) / 2;
            if (checkpoints[mid].blockNumber > timepoint) high = mid;
            else low = mid + 1;
        }
        return low == 0 ? 0 : checkpoints[low - 1].value;
    }

    ///////////////////////////////////////////
    // MODIFIERS
    ///////////////////////////////////////////

    modifier validAddress(address account) {
        require(account != address(0), "Invalid address");
        _;
    }

    modifier existingDao(bytes8 daoId) {
        require(daos[daoId].exists, "DAO does not exist");
        _;
    }

    modifier onlyDaoExecutor(bytes8 daoId) {
        require(msg.sender == daos[daoId].daoExecutor, "Not the DAO executor");
        _;
    }
}
