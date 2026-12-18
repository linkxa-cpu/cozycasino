#!/bin/bash
# one soak per setting: the rule changes the trajectories, so the
# record-once-evaluate-every-policy trick does not apply here
run() {
  sed -i "s/  COVER_PRESSURE_AT: .*,/  COVER_PRESSURE_AT: $1,/" cfg.js
  sed -i "s/  COVER_PRESSURE_MAX: .*,/  COVER_PRESSURE_MAX: $2,/" cfg.js
  echo "=== AT=$1 MAX=$2 ==="
  node tools/stopbot.js "$3" 2>&1 | grep -E "BEST POLICY|That is|never |level 1[0-5] "
}
