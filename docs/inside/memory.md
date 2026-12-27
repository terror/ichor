# Garbage collection

JavaScript programs never free memory. The engine has to find objects that can no
longer be reached and reuse their space. Ichor does this in two ways, because young
and old objects behave differently.

## The nursery

Most objects are used briefly. This program makes two million objects and keeps
one:

```js
let last;

for (let i = 0; i < 2000000; i++) {
  last = { index: i };
}

console.log(last);
```

```output
{ index: 1999999 }
```

After every 16 MB of allocation, Ichor collects the young objects, meaning those
made since the previous collection. It starts from the variables that are in use,
follows references to young objects, and marks what it finds. Whole ranges that
weren't marked are then free. The cost depends on what survived, so two million
short-lived objects cost close to nothing to free.

A young object may be referenced only by an old one, and searching all old objects
would defeat the purpose. So when a program stores something in an old object, that
object goes on a list, and the collection starts from the list too. For large
arrays only the element that changed is listed. This is known as a write barrier.

Some programs do keep most of what they allocate, for example while reading a large
file. If a young collection frees less than a quarter of what was allocated, the
next eight keep everything without looking.

## The full collection

Objects that survive are old. Once the heap has doubled since the last full
collection, and is at least 64 MB, Ichor collects the old ones as well.

Doing that at once would stop the program for as long as it takes to visit every
object. Instead it is split into slices that alternate with your program, one for
every 500 kB allocated. Slices first mark what can be reached, then free the rest.

The program keeps changing objects between slices, so an object that was already
visited may later get a reference to one that wasn't. The list of changed objects
solves this too: marking ends by going over the list and the variables in use once
more.

## Weak references

A `WeakMap` keeps a value alive only while its key is alive, and the value may in
turn keep another key alive. Marking ends by going over the weak maps until nothing
new turns up. After that, `WeakRef`s to dead objects are cleared, and callbacks of a
`FinalizationRegistry` are queued.

When this happens depends on how much a program allocates, so don't rely on the
timing.

## Finding mistakes

A collector that frees too much fails much later, somewhere else. In stress mode
Ichor collects all the time, and checks its marks by tracing everything a second
time.
`just stress` runs the conformance suite that way, and
[the fuzzer](../contributing/testing.md) uses the same mode.

The code is in `engine/src/collector.blood`, `engine/src/heap.blood` and
`engine/src/arenas.blood`.
