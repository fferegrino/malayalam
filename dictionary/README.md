# English → Malayalam dictionary data

`ekkurup.json` is adapted from the **E.K. Kurup corpus**, an English–Malayalam
dictionary and thesaurus compiled by E.K. Kurup over 20 years and published by
Olam: https://olam.in/p/open/ekkurup

It is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
(full text in `LICENSE`), and so is this adapted version. Changes from the original:

- each Malayalam synonym group keeps only its first 5 words, and each English group its first 8
- the visarga written as an ASCII colon (`ദു:ഖം`) is replaced with `ഃ`
- homograph numbers are dropped from headwords (`bank-1` → `bank`)
- senses with no Malayalam words are dropped

Rebuild it with:

```sh
curl -LO https://olam.in/files/ekkurup.tar.gz && tar xzf ekkurup.tar.gz
node dictionary/build.js ekkurup.yml
```

The rest of this repository is not covered by this licence.
