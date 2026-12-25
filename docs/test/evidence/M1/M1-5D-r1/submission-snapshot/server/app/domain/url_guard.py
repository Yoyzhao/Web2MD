from __future__ import annotations

import ipaddress
import re
from dataclasses import dataclass
from urllib.parse import urlsplit, urlunsplit

from app.core.constants import ALLOWED_SCHEMES, URL_MAX_LENGTH
from app.domain.errors import DomainError

_BSD_IPV4_RE = re.compile(r"^(?:0[xX][0-9a-fA-F]+|[0-9]+)(?:\.(?:0[xX][0-9a-fA-F]+|[0-9]+)){0,3}$")


@dataclass(frozen=True)
class ValidatedUrl:
    url: str
    scheme: str
    host: str
    port: int
    is_ip_literal: bool

    @property
    def host_header(self) -> str:
        host_part = f"[{self.host}]" if ":" in self.host and not self.host.startswith("[") else self.host
        is_default = (self.scheme == "http" and self.port == 80) or (self.scheme == "https" and self.port == 443)
        return host_part if is_default else f"{host_part}:{self.port}"


def _parse_ipv4_part(part: str) -> int:
    low = part.lower()
    if low.startswith("0x"):
        hex_digits = part[2:]
        if not hex_digits:
            raise ValueError("empty hex digits")
        return int(hex_digits, 16)
    if len(part) > 1 and part.startswith("0"):
        return int(part, 8)
    return int(part, 10)


def parse_bsd_ipv4(host: str) -> str | None:
    """按 BSD inet_aton 语义解析十进制/十六进制/前导八进制/短写 IPv4 字面量；非数字型输入返回 None。"""
    if not _BSD_IPV4_RE.match(host):
        return None
    parts = host.split(".")
    nums = [_parse_ipv4_part(p) for p in parts]
    for n in nums[:-1]:
        if n < 0 or n > 255:
            raise ValueError(f"IPv4 分段越界：{n}")
    last_limit = 256 ** (5 - len(parts))
    if nums[-1] < 0 or nums[-1] >= last_limit:
        raise ValueError(f"IPv4 末段越界：{nums[-1]}")
    if len(parts) == 1:
        val = nums[0]
    elif len(parts) == 2:
        val = (nums[0] << 24) | nums[1]
    elif len(parts) == 3:
        val = (nums[0] << 24) | (nums[1] << 16) | nums[2]
    else:
        val = (nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]
    return str(ipaddress.IPv4Address(val))


def normalize_host_and_kind(host_raw: str) -> tuple[str, bool]:
    """返回 (规范化 host 不带方括号, 是否 IP 字面量)；非法 host 抛 INVALID_URL。"""
    if not host_raw:
        raise DomainError("INVALID_URL", 400, "URL 缺少有效主机名")
    h = host_raw.strip()
    if h.startswith("[") and h.endswith("]"):
        h = h[1:-1]
    if not h or any(ord(c) <= 32 or ord(c) == 127 for c in h) or ("%" in h and ":" not in h):
        raise DomainError("INVALID_URL", 400, "主机名包含非法字符或空白")

    # 1) 标准 IP 字面量（含 IPv6 与 IPv4-mapped IPv6 解包）
    try:
        ip_obj = ipaddress.ip_address(h)
    except ValueError:
        ip_obj = None
    if ip_obj is not None:
        if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
            return str(ip_obj.ipv4_mapped), True
        return str(ip_obj), True

    # 2) 非标准数字型 IPv4（十进制整数、0x 十六进制、前导八进制、短写如 127.1）
    if _BSD_IPV4_RE.match(h):
        try:
            parsed_v4 = parse_bsd_ipv4(h)
        except ValueError as exc:
            raise DomainError("INVALID_URL", 400, f"IP 字面量格式无效：{exc}") from exc
        if parsed_v4 is not None:
            return parsed_v4, True

    # 3) 普通域名：校验长度、标签与 IDNA 编码
    try:
        ascii_host = h.encode("idna").decode("ascii") if any(ord(ch) > 127 for ch in h) else h
    except UnicodeError as exc:
        raise DomainError("INVALID_URL", 400, "域名 IDNA 编码无效") from exc
    low = ascii_host.lower().rstrip(".")
    if not low or len(low) > 253:
        raise DomainError("INVALID_URL", 400, "域名长度为空或超过 253 字符上限")
    labels = low.split(".")
    for label in labels:
        if not label or len(label) > 63 or label.startswith("-") or label.endswith("-"):
            raise DomainError("INVALID_URL", 400, f"域名标签不合法：{label[:20]}")
        if not re.match(r"^[a-z0-9_-]+$", label):
            raise DomainError("INVALID_URL", 400, "域名包含不允许的字符")
    return low, False


def validate_http_url(raw: str) -> ValidatedUrl:
    """校验 URL 协议（仅 http/https）、userinfo 禁用、端口与主机语法，返回规范化 ValidatedUrl。"""
    if not isinstance(raw, str) or not raw.strip():
        raise DomainError("INVALID_URL", 400, "URL 不能为空，请输入完整的 http/https 地址")
    text = raw.strip()
    if len(text) > URL_MAX_LENGTH:
        raise DomainError("INVALID_URL", 400, f"URL 长度超过 {URL_MAX_LENGTH} 字符上限")
    if any(ord(ch) <= 32 or ord(ch) == 127 for ch in text):
        raise DomainError("INVALID_URL", 400, "URL 包含非法空白或控制字符")

    try:
        parts = urlsplit(text)
    except ValueError as exc:
        raise DomainError("INVALID_URL", 400, "URL 语法解析失败（检查方括号/IPv6 格式）") from exc

    scheme = (parts.scheme or "").lower()
    if not scheme:
        raise DomainError("INVALID_URL", 400, "URL 缺少协议前缀（需以 http:// 或 https:// 开头）")
    if scheme not in ALLOWED_SCHEMES:
        raise DomainError("UNSUPPORTED_PROTOCOL", 400, f"仅支持 http/https 协议，不支持 {scheme} 协议")

    if "@" in parts.netloc or parts.username is not None or parts.password is not None:
        raise DomainError("INVALID_URL", 400, "URL 不允许包含 userinfo 账号密码信息（@ 前内容被拒绝）")

    try:
        explicit_port = parts.port
    except ValueError as exc:
        raise DomainError("INVALID_URL", 400, "URL 端口无效（需为 1–65535 整数）") from exc
    port = explicit_port if explicit_port is not None else (80 if scheme == "http" else 443)
    if port < 1 or port > 65535:
        raise DomainError("INVALID_URL", 400, "URL 端口必须在 1–65535 范围内")

    host_raw = parts.hostname
    if host_raw is None:
        raise DomainError("INVALID_URL", 400, "URL 缺少主机名")
    host, is_ip = normalize_host_and_kind(host_raw)

    host_part = f"[{host}]" if ":" in host else host
    netloc = f"{host_part}:{explicit_port}" if explicit_port is not None else host_part
    path = parts.path or "/"
    normalized_url = urlunsplit((scheme, netloc, path, parts.query, ""))

    return ValidatedUrl(url=normalized_url, scheme=scheme, host=host, port=port, is_ip_literal=is_ip)


__all__ = ["ValidatedUrl", "validate_http_url", "parse_bsd_ipv4", "normalize_host_and_kind"]
