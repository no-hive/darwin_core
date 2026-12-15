// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

contract DarwinAccount {
    AccountRegistry public immutable registry;
    bytes32 public immutable id;

    constructor(bytes32 accountId) {
        registry = AccountRegistry(msg.sender);
        id = accountId;
    }

    function execute(address target, bytes calldata data) external returns (bytes memory) {
        require(registry.ownerOf(id) == msg.sender, "Not account wallet");
        require(target != address(registry), "Registry call blocked");
        require(target.code.length > 0, "Invalid target");
        (bool ok, bytes memory result) = target.call(data);
        if (!ok) {
            assembly { revert(add(result, 32), mload(result)) }
        }
        return result;
    }
}

/// @notice Maps a unique lowercase account name to a wallet. Wallet changes require both wallets.
contract AccountRegistry {
    struct Account {
        address wallet;
        address pendingWallet;
    }
    mapping(bytes32 => Account) private accounts;
    mapping(address => bytes32) public walletAccount;
    event AccountCreated(bytes32 indexed id, string name, address indexed wallet);
    event WalletChangeRequested(bytes32 indexed id, address indexed wallet);
    event WalletChanged(bytes32 indexed id, address indexed previousWallet, address indexed newWallet);

    mapping(bytes32 => address) public accountAddress;
    mapping(bytes32 => string) public names;
    event WalletChangeCancelled(bytes32 indexed id);

    function ownerOf(bytes32 id) external view returns (address) {
        return accounts[id].wallet;
    }

    function cancelWalletChange(string calldata name) external {
        bytes32 id = keccak256(bytes(name));
        require(accounts[id].wallet == msg.sender, "Not account wallet");
        delete accounts[id].pendingWallet;
        emit WalletChangeCancelled(id);
    }

    function register(string calldata name) external {
        bytes calldata value = bytes(name);
        require(value.length >= 3 && value.length <= 32, "Invalid name length");
        for (uint256 i; i < value.length; ++i) {
            bytes1 c = value[i];
            require((c >= 0x61 && c <= 0x7a) || (c >= 0x30 && c <= 0x39) || c == 0x5f, "Invalid name");
        }
        bytes32 id = keccak256(value);
        require(accounts[id].wallet == address(0), "Name taken");
        require(walletAccount[msg.sender] == bytes32(0), "Wallet already registered");
        accounts[id].wallet = msg.sender;
        walletAccount[msg.sender] = id;
        names[id] = name;
        accountAddress[id] = address(new DarwinAccount(id));
        emit AccountCreated(id, name, msg.sender);
    }

    function requestWalletChange(string calldata name, address wallet) external {
        bytes32 id = keccak256(bytes(name));
        Account storage item = accounts[id];
        require(item.wallet == msg.sender, "Not account wallet");
        require(wallet != address(0) && wallet != msg.sender, "Invalid wallet");
        require(walletAccount[wallet] == bytes32(0), "Wallet already registered");
        item.pendingWallet = wallet;
        emit WalletChangeRequested(id, wallet);
    }

    function acceptWalletChange(string calldata name) external {
        bytes32 id = keccak256(bytes(name));
        Account storage item = accounts[id];
        require(item.pendingWallet == msg.sender, "Not pending wallet");
        require(walletAccount[msg.sender] == bytes32(0), "Wallet already registered");
        address previous = item.wallet;
        delete walletAccount[previous];
        walletAccount[msg.sender] = id;
        item.wallet = msg.sender;
        delete item.pendingWallet;
        emit WalletChanged(id, previous, msg.sender);
    }

    function account(string calldata name) external view returns (address wallet, address pendingWallet) {
        Account storage item = accounts[keccak256(bytes(name))];
        return (item.wallet, item.pendingWallet);
    }
}
