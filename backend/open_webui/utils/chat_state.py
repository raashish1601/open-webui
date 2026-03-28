from __future__ import annotations

from typing import Any


def _content_has_visible_text(content: Any) -> bool:
    if content is None:
        return False

    if isinstance(content, str):
        return bool(content.strip())

    if isinstance(content, list):
        return any(_content_has_visible_text(item) for item in content)

    if isinstance(content, dict):
        return any(_content_has_visible_text(content.get(key)) for key in ('text', 'content'))

    return bool(content)


def normalize_assistant_message_state(message: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(message, dict):
        return message

    if message.get('role') != 'assistant':
        return message

    if any(key in message for key in ('done', 'status', 'statusHistory', 'status_history')):
        return message

    if message.get('error') or message.get('output'):
        return message

    if message.get('tool_calls') or message.get('tool_call_id'):
        return message

    if any(message.get(key) for key in ('files', 'sources', 'embeds')):
        return message

    if _content_has_visible_text(message.get('content')):
        return message

    return {
        **message,
        'done': False,
    }


def normalize_chat_history_message_states(chat: dict[str, Any]) -> dict[str, Any]:
    history = chat.get('history')
    if not isinstance(history, dict):
        return chat

    messages = history.get('messages')
    if not isinstance(messages, dict):
        return chat

    normalized_messages = {}
    changed = False

    for message_id, message in messages.items():
        if not isinstance(message, dict):
            normalized_messages[message_id] = message
            continue

        normalized_message = normalize_assistant_message_state(message)
        normalized_messages[message_id] = normalized_message
        changed = changed or normalized_message is not message

    if not changed:
        return chat

    return {
        **chat,
        'history': {
            **history,
            'messages': normalized_messages,
        },
    }
