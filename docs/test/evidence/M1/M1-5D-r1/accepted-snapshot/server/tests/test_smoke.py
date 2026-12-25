import pytest
import pytest_asyncio

import app


@pytest_asyncio.fixture
async def sample_async_payload() -> dict[str, str]:
    return {"status": "ok", "version": app.__version__}


@pytest.mark.asyncio
async def test_async_fixture_smoke(sample_async_payload: dict[str, str]) -> None:
    assert sample_async_payload["status"] == "ok"
    assert sample_async_payload["version"] == "0.1.0"


def test_backend_package_metadata_smoke() -> None:
    assert app.__name__ == "app"
    assert app.__version__ == "0.1.0"
