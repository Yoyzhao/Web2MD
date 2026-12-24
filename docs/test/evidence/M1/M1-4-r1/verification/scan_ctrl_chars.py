from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from tasks_data_a import TASKS_A
from tasks_data_b import TASKS_B
from tasks_data_c import TASKS_C
from tasks_data_d import TASKS_D
from tasks_data_e import TASKS_E

ALL = TASKS_A + TASKS_B + TASKS_C + TASKS_D + TASKS_E


def iter_items(obj, path=""):
    if isinstance(obj, str):
        yield path, obj
    elif isinstance(obj, (list, tuple)):
        for i, x in enumerate(obj):
            yield from iter_items(x, f"{path}[{i}]")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield from iter_items(v, f"{path}.{k}")


bad = 0
for t in ALL:
    for path, s in iter_items(t, t["id"]):
        if "\r" in s or "\n" in s or "\t" in s:
            bad += 1
            print("CTRL:", path, repr(s[max(0, min([i for i in [s.find('\r'), s.find('\n'), s.find('\t')] if i >= 0]) - 30):][:100]))
print("TOTAL CTRL STRINGS:", bad)
