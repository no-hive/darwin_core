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

/// @title Score Storage as a Service
/// @notice A shared storage contract for DAO scores and voting power.
/// @dev Planned functionality includes DAO-specific score sources, recognition
///      between DAOs, historical snapshots, and forks of existing DAOs.
///
///      Governors will read historical scores for decisions, while authorized
///      modules will update the contributions they manage for each DAO.
contract ScoreStorage {}
