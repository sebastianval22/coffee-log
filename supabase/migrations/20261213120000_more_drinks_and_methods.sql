-- More drinks for café visits and more brew methods for bags (only adds enum values; no data changes).

alter type public.method_t add value if not exists 'americano';
alter type public.method_t add value if not exists 'macchiato';
alter type public.method_t add value if not exists 'mocha';
alter type public.method_t add value if not exists 'ristretto';
alter type public.method_t add value if not exists 'pour_over';
alter type public.method_t add value if not exists 'kalita';
alter type public.method_t add value if not exists 'siphon';
alter type public.method_t add value if not exists 'clever';
