from __future__ import annotations

import ipaddress
from collections.abc import Iterable

# 显式 CIDR 集合（不信单一 is_private / is_reserved 标志，规避 Python 3.13 ::1 is_reserved 语义变化）
LOOPBACK_NETS: tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...] = (
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("::1/128"),
)
PRIVATE_NETS: tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...] = (
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("fc00::/7"),
)
CGNAT_NETS: tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...] = (ipaddress.ip_network("100.64.0.0/10"),)
LINK_LOCAL_NETS: tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...] = (
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("fe80::/10"),
)
UNSPECIFIED_NETS: tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...] = (
    ipaddress.ip_network("0.0.0.0/32"),
    ipaddress.ip_network("::/128"),
)


def _parse_and_unwrap(ip_str: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    if not isinstance(ip_str, str) or not ip_str.strip():
        return None
    try:
        ip = ipaddress.ip_address(ip_str.strip())
    except ValueError:
        return None
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        return ip.ipv4_mapped
    return ip


def _in_any(
    ip: ipaddress.IPv4Address | ipaddress.IPv6Address, nets: Iterable[ipaddress.IPv4Network | ipaddress.IPv6Network]
) -> bool:
    for net in nets:
        if net.version == ip.version and ip in net:
            return True
    return False


def classify_blocked_ip(ip_str: str) -> str:
    """返回 IP 分类标签。

    loopback/private/cgnat 为可单次授权类别；linkLocal/unspecified/multicast 等恒拒；全局单播返回 global。
    """
    ip = _parse_and_unwrap(ip_str)
    if ip is None:
        return "invalid"
    if _in_any(ip, LINK_LOCAL_NETS) or ip.is_link_local:
        return "linkLocal"
    if _in_any(ip, UNSPECIFIED_NETS) or ip.is_unspecified:
        return "unspecified"
    if ip.is_multicast:
        return "multicast"
    if isinstance(ip, ipaddress.IPv4Address) and int(ip) == 0xFFFFFFFF:
        return "broadcast"
    if _in_any(ip, LOOPBACK_NETS):
        return "loopback"
    if _in_any(ip, PRIVATE_NETS):
        return "private"
    if _in_any(ip, CGNAT_NETS):
        return "cgnat"
    if ip.is_global:
        return "global"
    return "reserved"


def is_ip_allowed(ip_str: str, allow_private: bool) -> bool:
    """fail-closed 判定是否允许连接该 IP。

    链路本地/未指定/组播/广播恒拒；环回/私网/CGNAT 仅 allow_private=True 放行；其余须 is_global。
    """
    ip = _parse_and_unwrap(ip_str)
    if ip is None:
        return False

    # 第一优先级恒拒清单：开关无法放行
    if _in_any(ip, LINK_LOCAL_NETS) or ip.is_link_local:
        return False
    if _in_any(ip, UNSPECIFIED_NETS) or ip.is_unspecified:
        return False
    if ip.is_multicast:
        return False
    if isinstance(ip, ipaddress.IPv4Address) and int(ip) == 0xFFFFFFFF:
        return False

    # 第二优先级显式可授权网段（先判 loopback 再判 is_reserved，兼容 Python 3.13 ::1）
    if _in_any(ip, LOOPBACK_NETS) or _in_any(ip, PRIVATE_NETS) or _in_any(ip, CGNAT_NETS):
        return bool(allow_private)

    # 其余地址须为全局单播
    return bool(ip.is_global)


__all__ = [
    "is_ip_allowed",
    "classify_blocked_ip",
    "LOOPBACK_NETS",
    "PRIVATE_NETS",
    "CGNAT_NETS",
    "LINK_LOCAL_NETS",
    "UNSPECIFIED_NETS",
]
