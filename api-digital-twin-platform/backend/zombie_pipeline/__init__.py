"""
Zombie API Detection Pipeline
===============================

End-to-end pipeline for detecting unused (zombie) API endpoints
in a GitHub repository by analyzing source code, building call
graphs, and scoring risk with ML.
"""

from zombie_pipeline.pipeline import run_zombie_pipeline

__all__ = ["run_zombie_pipeline"]
