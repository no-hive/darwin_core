// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

/// @title Score Storage as a Service
/// @notice A shared storage contract for DAO scores and voting power.
/// @dev Planned functionality includes DAO-specific score sources, recognition
///      between DAOs, historical snapshots, and forks of existing DAOs.
///
///      Governors will read historical scores for decisions, while authorized
///      modules will update the contributions they manage for each DAO.
contract ScoreStorage {}
