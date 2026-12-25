from __future__ import annotations

from pathlib import Path

import pytest

from app.domain.errors import DomainError
from app.domain.ip_policy import classify_blocked_ip, is_ip_allowed
from app.domain.url_guard import parse_bsd_ipv4, validate_http_url

APP_DIR = Path(__file__).resolve().parents[1] / "app"


@pytest.mark.parametrize(
    ("raw", "expected_code"),
    [
        ("file:///C:/Windows/win.ini", "UNSUPPORTED_PROTOCOL"),
        ("ftp://example.com/pub", "UNSUPPORTED_PROTOCOL"),
        ("javascript:alert(1)", "UNSUPPORTED_PROTOCOL"),
        ("data:text/html;base64,PHNjcmlwdD4=", "UNSUPPORTED_PROTOCOL"),
        ("gopher://example.com/", "UNSUPPORTED_PROTOCOL"),
        ("example.com/no-scheme", "INVALID_URL"),
        ("", "INVALID_URL"),
        ("   ", "INVALID_URL"),
        ("http://trusted@127.0.0.1/", "INVALID_URL"),
        ("http://user:pass@example.com/", "INVALID_URL"),
        ("http://@example.com/", "INVALID_URL"),
        ("http:///only-path", "INVALID_URL"),
        ("http://[::1/incomplete-bracket", "INVALID_URL"),
        ("http://example.com:99999/x", "INVALID_URL"),
        ("http://example.com:abc/x", "INVALID_URL"),
        ("http://example.com/a b", "INVALID_URL"),
        ("http://999.999.999.999/x", "INVALID_URL"),
        ("http://256.1.1.1/x", "INVALID_URL"),
        ("http://-bad.example.com/", "INVALID_URL"),
        ("http://example..com/", "INVALID_URL"),
    ],
)
def test_url_guard_rejects_invalid_protocol_userinfo_host(raw: str, expected_code: str) -> None:
    with pytest.raises(DomainError) as ei:
        validate_http_url(raw)
    assert ei.value.code == expected_code
    assert ei.value.http_status == 400


@pytest.mark.parametrize(
    ("raw", "expected_host", "expected_port", "expected_ip_lit"),
    [
        ("http://Example.COM/path?q=1#frag", "example.com", 80, False),
        ("https://Example.COM:443/a", "example.com", 443, False),
        ("https://example.com:8443/x?y=1&z=2", "example.com", 8443, False),
        ("http://[::1]:8080/x", "::1", 8080, True),
        ("http://127.0.0.1:9000", "127.0.0.1", 9000, True),
        ("http://2130706433:8080/a", "127.0.0.1", 8080, True),
        ("http://0x7f000001/a", "127.0.0.1", 80, True),
        ("http://0177.0.0.1/a", "127.0.0.1", 80, True),
        ("http://127.1/a", "127.0.0.1", 80, True),
        ("http://0x0a000001/a", "10.0.0.1", 80, True),
        ("http://167772161/a", "10.0.0.1", 80, True),
    ],
)
def test_url_guard_normalizes_valid_urls_and_obfuscated_ipv4(
    raw: str, expected_host: str, expected_port: int, expected_ip_lit: bool
) -> None:
    v = validate_http_url(raw)
    assert v.host == expected_host and v.port == expected_port and v.is_ip_literal is expected_ip_lit
    assert "#" not in v.url and "@" not in v.url
    assert v.url.startswith(v.scheme + "://")


def test_url_query_preserved_in_request_but_fragment_dropped() -> None:
    v = validate_http_url("https://example.com/search?q=abc&page=2#section-1")
    assert v.url == "https://example.com/search?q=abc&page=2"
    assert v.host_header == "example.com"
    v2 = validate_http_url("http://127.0.0.1:18081/x")
    assert v2.host_header == "127.0.0.1:18081"


def test_bsd_ipv4_edge_and_invalid() -> None:
    assert parse_bsd_ipv4("2130706433") == "127.0.0.1"
    assert parse_bsd_ipv4("0x7f000001") == "127.0.0.1"
    assert parse_bsd_ipv4("not-a-number") is None
    with pytest.raises(ValueError):
        parse_bsd_ipv4("1.2.3.999")


@pytest.mark.parametrize(
    ("ip", "allow_false_expected", "allow_true_expected", "category"),
    [
        # 环回（含 IPv6 与 IPv4-mapped IPv6）
        ("127.0.0.1", False, True, "loopback"),
        ("127.255.255.254", False, True, "loopback"),
        ("::1", False, True, "loopback"),
        ("::ffff:127.0.0.1", False, True, "loopback"),
        # 私网与边界（172.15 / 172.32 不在私网段）
        ("10.0.0.1", False, True, "private"),
        ("10.255.255.255", False, True, "private"),
        ("172.16.0.1", False, True, "private"),
        ("172.31.255.255", False, True, "private"),
        ("172.15.255.255", True, True, "global"),
        ("172.32.0.1", True, True, "global"),
        ("192.168.0.1", False, True, "private"),
        ("192.168.255.255", False, True, "private"),
        ("fc00::1", False, True, "private"),
        ("fdff:ffff::1", False, True, "private"),
        # CGNAT 及边界 100.63 / 100.128
        ("100.64.0.1", False, True, "cgnat"),
        ("100.127.255.254", False, True, "cgnat"),
        ("100.63.255.254", True, True, "global"),
        ("100.128.0.1", True, True, "global"),
        # 恒拒清单：开关 True 也不放行
        ("169.254.169.254", False, False, "linkLocal"),
        ("169.254.1.1", False, False, "linkLocal"),
        ("fe80::1", False, False, "linkLocal"),
        ("::ffff:169.254.1.1", False, False, "linkLocal"),
        ("0.0.0." + "0", False, False, "unspecified"),
        ("::", False, False, "unspecified"),
        ("224.0.0.1", False, False, "multicast"),
        ("ff02::1", False, False, "multicast"),
        ("255.255.255.255", False, False, "broadcast"),
        # 保留/非全局兜底 fail-closed
        ("198.18.0.1", False, False, "reserved"),
        # 公网全局单播
        ("93.184.216.34", True, True, "global"),
        ("8.8.8.8", True, True, "global"),
        ("2606:4700:4700::1111", True, True, "global"),
    ],
)
def test_ip_policy_matrix(ip: str, allow_false_expected: bool, allow_true_expected: bool, category: str) -> None:
    assert is_ip_allowed(ip, False) is allow_false_expected
    assert is_ip_allowed(ip, True) is allow_true_expected
    assert classify_blocked_ip(ip) == category


@pytest.mark.parametrize("bad_ip", ["not-an-ip", "", "999.999.1.1", "0177.0.0.1"])
def test_ip_policy_fail_closed_on_non_canonical_strings(bad_ip: str) -> None:
    assert is_ip_allowed(bad_ip, True) is False


def test_domain_guard_modules_no_forbidden_imports() -> None:
    for name in ("url_guard.py", "ip_policy.py"):
        text = (APP_DIR / "domain" / name).read_text(encoding="utf-8")
        assert "fastapi" not in text
        assert "httpx" not in text
        assert "services" not in text
