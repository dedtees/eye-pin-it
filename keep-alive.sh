#!/bin/bash
# Keep Supabase project alive by pinging the API every 3 days
# Free tier pauses after 7 days of inactivity — this prevents that

SUPABASE_URL="https://ckoyvtwnvugfcdrytwnc.supabase.co"
SUPABASE_KEY="***"

# Ping the REST API
curl -s -o /dev/null -w "%{http_code}" "$SUPABASE_URL/rest/v1/location_pins?select=id&limit=1" \
  -H "apikey: ***" \
  -H "Authorization: Bearer ***" > /tmp/supabase-ping-result.txt 2>&1

# Also ping the live app
curl -s -o /dev/null "https://pins.pinpointplayground.com/api/pins" 2>&1

echo "$(date): Supabase ping result: $(cat /tmp/supabase-ping-result.txt)" >> /Users/pinbot/.openclaw/workspace/location-pins/keep-alive.log
