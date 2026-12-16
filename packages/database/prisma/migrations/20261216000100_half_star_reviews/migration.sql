-- Half steps are exactly representable in double precision.
ALTER TABLE "Review"
  ALTER COLUMN "rating" TYPE DOUBLE PRECISION,
  ADD CONSTRAINT "Review_rating_half_steps" CHECK ("rating" IN (0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5));
