#!/usr/bin/env python3
"""Checks that a preview build holds the published lines of a component, and no dropped one."""
import os
import sys

site = os.path.join(os.path.dirname(__file__), '..', 'build', 'preview')
expected = ['index.html', 'cassini/dev/index.html', 'cassini/0.5.0/index.html', 'cassini/0.4.0/index.html', 'home/index.html']
missing = [p for p in expected if not os.path.isfile(os.path.join(site, p))]
dropped = [p for p in ['cassini/0.3.0'] if os.path.exists(os.path.join(site, p))]
print('missing:', missing, 'dropped lines present:', dropped)
sys.exit(1 if missing or dropped else 0)
