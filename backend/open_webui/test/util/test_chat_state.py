import importlib.util
from pathlib import Path

CHAT_STATE_PATH = Path(__file__).resolve().parents[2] / 'utils' / 'chat_state.py'


spec = importlib.util.spec_from_file_location('chat_state', CHAT_STATE_PATH)
chat_state = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chat_state)

normalize_assistant_message_state = chat_state.normalize_assistant_message_state
normalize_chat_history_message_states = chat_state.normalize_chat_history_message_states


def test_normalize_assistant_message_state_marks_empty_placeholder_pending():
    message = {
        'id': 'assistant-1',
        'role': 'assistant',
        'content': '',
    }

    assert normalize_assistant_message_state(message) == {
        'id': 'assistant-1',
        'role': 'assistant',
        'content': '',
        'done': False,
    }


def test_normalize_assistant_message_state_leaves_completed_message_unchanged():
    message = {
        'id': 'assistant-1',
        'role': 'assistant',
        'content': 'Done.',
    }

    assert normalize_assistant_message_state(message) == message


def test_normalize_assistant_message_state_keeps_tool_call_messages_unchanged():
    message = {
        'id': 'assistant-1',
        'role': 'assistant',
        'content': '',
        'tool_calls': [
            {
                'id': 'call_1',
                'type': 'function',
                'function': {'name': 'weather', 'arguments': '{}'},
            }
        ],
    }

    assert normalize_assistant_message_state(message) == message


def test_normalize_chat_history_message_states_only_marks_empty_assistant_placeholders():
    chat = {
        'title': 'New Chat',
        'history': {
            'currentId': 'assistant-1',
            'messages': {
                'user-1': {
                    'id': 'user-1',
                    'role': 'user',
                    'content': 'Hello',
                },
                'assistant-1': {
                    'id': 'assistant-1',
                    'role': 'assistant',
                    'content': '',
                },
                'assistant-2': {
                    'id': 'assistant-2',
                    'role': 'assistant',
                    'content': 'Completed response',
                },
            },
        },
    }

    normalized = normalize_chat_history_message_states(chat)

    assert normalized['history']['messages']['user-1'] == chat['history']['messages']['user-1']
    assert normalized['history']['messages']['assistant-1']['done'] is False
    assert normalized['history']['messages']['assistant-2'] == chat['history']['messages']['assistant-2']
