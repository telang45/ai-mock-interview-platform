from typing import Optional, Dict, Any

class LiveSessionStore:
    def __init__(self):
        # Stores session state as:
        # {
        #     session_id: {
        #         "domain": str,
        #         "first_question": str,
        #         "history": [
        #             {
        #                 "question": str,
        #                 "analysis_summary": dict
        #             },
        #             ...
        #         ]
        #     }
        # }
        self._sessions: Dict[int, Dict[str, Any]] = {}

    def init_session(self, session_id: int, domain: Optional[str], first_question: Optional[str]):
        self._sessions[session_id] = {
            "domain": domain,
            "first_question": first_question,
            "history": []
        }

    def append_turn(self, session_id: int, question: str, analysis_summary: dict):
        if session_id in self._sessions:
            self._sessions[session_id]["history"].append({
                "question": question,
                "analysis_summary": analysis_summary
            })

    def get_context(self, session_id: int) -> dict:
        return self._sessions.get(session_id, {})

    def clear_session(self, session_id: int):
        if session_id in self._sessions:
            del self._sessions[session_id]

# Singleton instance for live session state tracking
session_store = LiveSessionStore()
