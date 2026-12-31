-- Two Wikipedia articles disagree on the pillar's date and weight, so the sentence no longer names either.
update public.dig_doors
set hook = 'Delhi''s Iron Pillar, more than 1,500 years old, was made by forge welding.'
where lang = 'en' and article_pageid = 44883 and door_pageid = 52631552;
