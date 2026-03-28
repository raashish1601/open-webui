import importlib.util
import sys
import types
from pathlib import Path


MISC_PATH = Path(__file__).resolve().parents[2] / "utils" / "misc.py"


def load_misc_module():
    sys.modules.pop("open_webui.utils.misc", None)
    aiohttp_module = types.ModuleType("aiohttp")
    aiohttp_module.ClientResponse = object
    aiohttp_module.ClientSession = object
    aiohttp_module.StreamReader = object
    aiohttp_module.__getattr__ = lambda name: object
    sys.modules["aiohttp"] = aiohttp_module

    mimeparse_module = types.ModuleType("mimeparse")
    mimeparse_module.best_match = lambda supported, header: supported[0] if supported else ""
    mimeparse_module.parse_mime_type = lambda value: ("", "", {})
    sys.modules["mimeparse"] = mimeparse_module

    open_webui_pkg = types.ModuleType("open_webui")
    open_webui_pkg.__path__ = []
    sys.modules["open_webui"] = open_webui_pkg

    utils_pkg = types.ModuleType("open_webui.utils")
    utils_pkg.__path__ = []
    sys.modules["open_webui.utils"] = utils_pkg

    env_module = types.ModuleType("open_webui.env")
    env_module.CHAT_STREAM_RESPONSE_CHUNK_MAX_BUFFER_SIZE = 0
    sys.modules["open_webui.env"] = env_module

    spec = importlib.util.spec_from_file_location("open_webui.utils.misc", MISC_PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["open_webui.utils.misc"] = module
    spec.loader.exec_module(module)
    return module


def test_convert_output_to_messages_preserves_reasoning_content_for_tool_calls():
    misc = load_misc_module()

    output = [
        {
            "type": "message",
            "content": [{"type": "output_text", "text": "I'll look that up."}],
        },
        {
            "type": "reasoning",
            "content": [{"type": "reasoning_text", "text": "Compare both cities first."}],
            "start_tag": "<think>",
            "end_tag": "</think>",
        },
        {
            "type": "function_call",
            "call_id": "call_weather",
            "name": "get_weather",
            "arguments": {"city": "New York"},
        },
    ]

    assert misc.convert_output_to_messages(output, raw=True) == [
        {
            "role": "assistant",
            "content": "I'll look that up.",
            "reasoning_content": "Compare both cities first.",
            "tool_calls": [
                {
                    "id": "call_weather",
                    "type": "function",
                    "function": {
                        "name": "get_weather",
                        "arguments": '{"city": "New York"}',
                    },
                }
            ],
        }
    ]


def test_convert_output_to_messages_keeps_reasoning_tags_without_tool_calls():
    misc = load_misc_module()

    output = [
        {
            "type": "message",
            "content": [{"type": "output_text", "text": "I'll think this through."}],
        },
        {
            "type": "reasoning",
            "content": [{"type": "reasoning_text", "text": "Compare both cities first."}],
            "start_tag": "<think>",
            "end_tag": "</think>",
        },
    ]

    assert misc.convert_output_to_messages(output, raw=True) == [
        {
            "role": "assistant",
            "content": "I'll think this through.\n<think>Compare both cities first.</think>",
        }
    ]
