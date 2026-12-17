#!/bin/bash
cd /home/claude/sm
N=500
echo "baseline|$(LOAD= node sim.js $N 2>&1 | grep 'level reached')"
for u in light thin opener third pockets headstart steady slowburn; do
  echo "$u|$(LOAD=$u node sim.js $N 2>&1 | grep 'level reached')"
done
