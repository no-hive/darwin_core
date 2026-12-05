# Agora Governor upstream

Source: https://github.com/voteagora/agora-governor

Upstream commit: `11a11641ce1f4f691c300d530eae3c7203593b85` (master).

The MVP retains AgoraGovernor, its hook interface and library, the governor
ABI, and the upstream audit. The Agora contract sources are unchanged. The
governor tests use a zero-address hook instead of Middleware; tests specific
to omitted modules were removed. Foundry settings and remappings were trimmed.
The complete upstream import is preserved in the previous repository commit.

The retained OpenZeppelin dependencies are copied from the upstream submodule
revision; unused files were removed:

- OpenZeppelin Contracts: `3d139e998b9843179d72b28a3264834b01baf160`.

Its license is included alongside the copied source. The existing
forge-std is not pinned to Agora's upstream revision.
