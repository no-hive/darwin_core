# Agora Governor upstream

Source: https://github.com/voteagora/agora-governor

Upstream commit: `11a11641ce1f4f691c300d530eae3c7203593b85` (master).

The `src`, `test`, `abis`, `audits`, `foundry.toml`, `remappings.txt`, and
`LICENSE` files are copied from that commit. Agora contract sources are
unchanged. The existing project README and forge-std library are retained.

The vendored dependency source trees are copied from the upstream submodule
revisions:

- OpenZeppelin Contracts: `3d139e998b9843179d72b28a3264834b01baf160`.
- Solady: `d467eb6a62c77c25d977baa0e513bf1b4a5f1e6c`.

Their licenses are included alongside the copied source. The existing
forge-std is not pinned to Agora's upstream revision.
