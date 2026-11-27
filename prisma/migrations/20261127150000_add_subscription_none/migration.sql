-- PostgreSQL must commit a new enum value before it is used in a default.
ALTER TYPE "SubStatus" ADD VALUE 'NONE' BEFORE 'PENDING';
