/* The ideas of Do the same, with a pen that draws. The rows are written with one letter for each card (see js/places/order-drawing.js): s step, h hop, r right, l left, 2 to 6 so many times, ) end, g grow, m mirror, i other ink.
   ROWS were found by a program that made every row of up to seven cards, and then looked at: no row with fewer cards draws the same picture, none of the same length does it with fewer repeats, each picture stands at one idea and one height only,
   and what the sentences of its idea say is true of it. tests/order-drawing.test.mjs proves all of this again. The generator mirrors, turns and moves them.
   Heights 1 and 2: step, right and left only, and the pen looks along the first line. Height 3: “times”. Up to here the pen draws along. From height 4 on: “hop”, “end”, and the pen waits for Draw, because running the row in the head is the puzzle there.
   Never put a hooked cross into ROWS, whole or in one ink, nor arms that all bend the same way: the test looks for them. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['order.drawing'], tell = P.spell, cut = a => a.replace(/\)/g, ''), sp = t => t.split(' ');
  const ROWS = {
    walk: {
      1: sp('srs ssrs srss'),
      2: sp('sssrs ssrss srsss srsrs srsls srrss')
    },
    yours: {
      1: sp('srs ssrs srss'),
      2: sp('sssrs ssrss srsss srsrs srsls srrss')
    },
    square: {
      3: sp('2sssr 2sssrs 2sssrss 2ssr 2ssrs 2ssrss 2srs 2srss 2rss 3sssr 3sssrs 3sssrss 3ssr 3ssrs 3ssrss 3sr 3srs 3srss 3rs 3rss 4sssr 4sssrs 4sssrss 4ssr 4ssrs 4ssrss 4sr 4srs 4srss 4rs 4rss')
    },
    stairs: {
      3: sp('2ssrsl 2srssl 2srsl 2srsls 2rssls 2rsls 2rslss 3ssrsl 3srssl 3srsl 3srsls 3rssls 3rsls 3rslss 4ssrsl 4srssl 4srsl 4srsls 4rssls 4rsls 4rslss 5srsl 5rsls')
    },
    once: {
      3: sp('ssr3s ssr4s ssr5s ssr6s ss3sr ss4sr srs6s sr3s sr3sl sr3rs sr4s sr4ss sr5s sr6s s2ssr s2srs s2rss s3ssr s3sr s3srs s3rss s4ssr s4sr s6s rsr3s rsr4s rsr5s rsr6s rsl3s rsl4s rsl5s rsl6s rs3sr rs3sl rs4sr rs4sl sssr4s sssr5s sssr6s sss3sr sss4sr'),
      4: sp('ssrs6s ssr3sl ssr3rs ss2ssr ss2srs ss3ssr ss4ssr srsr3s srsr4s srsr6s srsl3s srsl4s srsl6s srs3sr srs3sl srs4sl sr2ssl sr2srs sr2rss sr3ssl sr3srs sr3rss sr4srs sr4sls s2ssrs s2srss s2srsl s3sssr s3ssrs s3srss s3rsls s4sssr s4srsl s5srsl s5rsls rssr3s rssr5s rssr6s rssl3s rssl5s rssl6s rss3sr rss4sr rss4sl rsrs6s rsr3rs rsr4ss rsls6s rsl3ls rsl4ss rs2ssr rs2srs rs2sls rs2rss rs3ssr rs3ssl rs3srs rs3rss rs3lss rs4ssr')
    },
    dashes: {
      4: sp('2sssh 2ssh 2sshs 2sshh 2shs 2shss 2shhs 2hss 2hhss 3ssh 3sh 3shs 3shh 3srhl 3hs 3hss 3hhs 3hrsl 3rslh 3rhls 4sh 4srhl 4hs 4hrsl 4rslh 4rhls 5srhl 5hrsl 5rslh 5rhls 2ssrhl 2shrsl 2srshl 2srslh 2srhsl 2srhls 2hsrsl 2hrssl 2hrsls 2rsslh 2rshls'),
      5: sp('2rslsh 2rslhs 2rhsls 2rhlss 3ssrhl 3shrsl 3srshl 3srslh 3srhsl 3srhhl 3srhls 3hsrsl 3hhrsl 3hrssl 3hrsls 3rsslh 3rshls 3rslsh 3rslhs 3rslhh 3rhsls 3rhhls 3rhlss 4ssrhl 4shrsl 4srshl 4srslh 4srhsl 4srhhl 4srhls 4hsrsl 4hhrsl 4hrssl 4hrsls 4rsslh 4rshls 4rslsh 4rslhs 4rslhh 4rhsls 4rhhls 4rhlss'),
      6: sp('2sssrhl 2sshrsl 2ssrshl 2ssrhsl 2ssrhhl 2ssrhls 2shhrsl 2shrssl 2shrsls 2srsslh 2srshsl 2srshhl 2srslsh 2srslhs 2srslhh 2srhsls 2srhhsl 2srhhls 2hssrsl 2hsrssl 2hhsrsl 2hhrssl 2hhrsls 2hrslss 2rssslh 2rsshls 2rsslhs 2rsslhh 2rshsls 2rshlss 2rslssh 2rslshs 2rslhss 2rslhhs 2rhssls 2rhhsls 2rhhlss 3sssrhl 3ssrslh 3ssrhls 3shhrsl 3shrsls 3srsshl 3srshhl 3srslsh 3srslhs 3srhssl 3srhhsl 3srhlss 3hsrsls 3hhsrsl 3hhrsls 3rssslh 3rsshls 3rshsls 3rslssh 3rslshs 3rslshh 3rslhhs 3rhssls')
    },
    gaps: {
      4: sp('2sshr 2ssrh 2shsr 2shrs 2srsh 2srhs 2hssr 2hsrs 2hrss 2rssh 2rshs 2rhss 3sshr 3ssrh 3shsr 3shhr 3shr 3shrs 3srsh 3srh 3srhs 3srhh 3hssr 3hsr 3hsrs 3hhsr 3hhrs 3hrs 3hrss 3rssh 3rsh 3rshs 3rshh 3rhs 3rhss 3rhhs 4sshr 4ssrh 4shsr 4shhr 4shr 4shrs 4srsh 4srh 4srhs 4srhh 4hssr 4hsr 4hsrs 4hhsr 4hhrs 4hrs 4hrss 4rssh 4rsh 4rshs 4rshh 4rhs 4rhss 4rhhs'),
      5: sp('2ssshr 2sssrh 2sshhr 2sshrs 2ssrhs 2ssrhh 2shsrs 2shhsr 2shrss 2srssh 2srshh 2srhss 2hsssr 2hssrs 2hhssr 2hhsrs 2rsssh 2rsshs 2rshss 2rshhs 3ssshr 3sssrh 3sshhr 3sshrs 3ssrhs 3ssrhh 3shsrs 3shhsr 3shrss 3srssh 3srshh 3srhss 3hsssr 3hssrs 3hhssr 3hhsrs 3rsssh 3rsshs 3rshss 3rshhs 4ssshr 4sssrh 4sshhr 4sshrs 4ssrhs 4ssrhh 4shsrs 4shhsr 4shrss 4srssh 4srshh 4srhss 4hsssr 4hssrs 4hhssr 4hhsrs 4rsssh 4rsshs 4rshss 4rshhs'),
      6: sp('2ssshsr 2ssshrs 2sssrhh 2sshsrs 2sshrss 2ssrshs 2ssrhhs 2shssrs 2shhsrs 2srsssh 2srshss 2srsrhl 2srhhss 2srhlsr 2hssrss 2hhsrss 2hrslsr 2rsshss 2rshhss 2rslsrh 2rslhrs 2rhlsrs 3ssshhr 3sssrhs 3sshssr 3sshhrs 3ssrssh 3ssrhss 3shsssr 3shhssr 3srsssh 3srsshh 3srsrhl 3srslhl 3srhlsr 3hsssrs 3hhssrs 3hrsrsl 3rssshh 3rsshhs 3rsrhls 3rslslh 3rhrsls 4ssshsr 4sssrsh 4sshssr 4sshhsr 4ssrssh 4ssrshh 4shsssr 4shsrss 4shhrss 4srsshs 4srshhs 4srhhss 4hssrss 4hhssrs 4rssshs 4rsshss 4rslsrh')
    },
    eight: {
      4: sp('2sr3s 2sr4s 2sr5s 2r3s 2r4s 2r5s 3sr3s 3sr4s 3r3s 3r4s 3r5s 4sr3s 4sr4s 4r3s 4r4s 4r5s 2ssr3s 2ssr4s 2ssr5s 2rsl3s 2rsl4s 3ssr3s 3rsl3s 4ssr3s 2shr3s 2shr4s 2shr5s 2srh3s 2srh4s 2hsr3s 2hsr4s 2hsr5s 2hhr3s'),
      5: sp('2hhr4s 2hhr5s 2hrh3s 2hrh4s 2hr3s 2hr4s 2hr5s 2h3s 2rsh3s 2rhh3s 2rhr3s 2rhr4s 2rhr5s 2rhr6s 2rhl3s 2rhl4s 2rh3s 2rh4s 3shr3s 3srh3s 3hsr3s 3hhr3s 3hrh3s 3hr3s 3hr4s 3rsh3s 3rhh3s 3rhl3s 3rh3s 3rh4s 4shr3s 4srh3s 4hsr3s 4hhr3s 4hrh3s 4hr3s 4hr4s 4rsh3s 4rhh3s 4rh3s 4rh4s'),
      6: sp('2sssr4s 2sssr5s 2sshr3s 2sshr4s 2ssrh3s 2ssrh4s 2shsr3s 2shsr4s 2shhr3s 2shhr4s 2shhr5s 2shrh3s 2srsh3s 2srsl3s 2srhh3s 2srhr3s 2srhr5s 2srhr6s 2srhl3s 2hssr3s 2hssr5s 2hshr3s 2hshr4s 2hshr5s 2hsrh4s 2hhsr3s 2hhsr4s 2hhsr5s 2hrsr3s 2hrsr4s 2hrsr5s 2hrsr6s 2hrhr3s 2hrhr4s 2hrhr5s 2hrhr6s 2rssl3s 2rssl4s 2rshr3s 2rshr4s 2rshr6s 2rshl3s 2rshl4s 2rsrh3s 2rsrh5s 2rsrh6s 2rslh3s 2rhsr3s 2rhsr5s 2rhsr6s 2rhsl3s 2rhsl4s 2rhhr4s 2rhhr5s 2rhhr6s 2rhhl3s 2rhrs6s 2rhrh3s 2rhrh4s 2rhrh5s')
    },
    bigger: {
      5: sp('s24s)hr s24s)rs s24s)rh s34s)hr s34s)rs s34s)rh s44s)hr s44s)rh h24s)rs h34s)rs r24s)hl r24s)rs r24s)rh r24s)ls r24s)lh r25s)rs r25s)rh r25s)ls r25s)lh r34s)hl r34s)rs r34s)rh r34s)ls r34s)lh 24s)hr 24s)hrs 24s)rs 24s)rss 24s)rsh 24s)rsl 24s)rh 24s)rhs 24s)rhl 25s)rs 25s)rss 25s)rsh 25s)rsr 25s)rh 25s)rhs 26s)rsr 34s)hr 34s)rs 34s)rh 44s)hr 44s)rs 44s)rh')
    },
    plus: {
      5: sp('2srsrrs 2srrssr 2sr2rs 2sr2rss 2sr3rsl 2sr4rsl 2s2rrsr 2s3rrsr 2rssrrs 2rsrrss 2rs2srr 2rs2lsl 2r2rssr 3srsrrs 3srrssr 3sr2rs 3sr2rss 3sr3rsl 3sr4rsl 3rssrrs 3rsrrs 3rsrrss 3rs2srr 3rs2lsl 3r2ssrr 3r2srr 3r2rssr 3r2rrss 4r2rrss')
    },
    oblong: {
      6: sp('2sss2sr 2sss2rs 2ss2ssr 2ss2sr 2ss2srs 2ss2rs 2srsr3s 2srsr4s 2srsr5s 2srsr6s 2sr3lss 2s2sssr 2s2ssr 2s2ssrs 2s2sr 2s2srs 2s2srss 2s2rs 2s2rss 2rssr3s 2rssr4s 2rssr5s 2rssr6s 2rss3sl 2rsrs6s 2rsr3s 2rsr4s 2rsr4ss 2rsr5s 2rsr6s 2rs3ssl 2rs3sl 2r3sssl 2r3ssl 2r3sl 2r3lss')
    },
    outline: {
      6: sp('2srsrsl 2srslsr 2rsrsls 2rslsrs 3srsrsl 3srslsr 3rsrsls 3rslsrs 4srsrsl 4srslsr 4sr2sl 4rsrsls 4rslsrs 4rr3rs 4r2srsl 4r2sls 4r2lsrs')
    },
    comb: {
      7: sp('2ss2rsr 2sh2rsr 2sr3rs 2sr3rss 2sr3rsh 2s2rssr 2s2rsr 2hs2rsr 3ss2rsr 3sh2rsr 3sr3rs 3sr3rss 3sr3rsh 3s2rssr 3s2rsr 3hs2rsr 3h2rssr 3h2rsr 4ss2rsr 4sh2rsr 4sr3rs 4sr3rss 4sr3rsh 4s2rssr 4s2rsr 4hs2rsr 4h2rssr 4h2rsr 5sr3rs 5s2rssr 5s2rsr 5h2rssr 5h2rsr 6s2rssr 6s2rsr 6h2rssr 6h2rsr')
    },
    rows: {
      7: sp('2ss4ssr 2ss4srs 2sr5ssl 2sr5sls 2s4sr 2s4rs 2r5sl 2rs5sls 2rs5lss 2rr6srs 2r5ssl 2r5lss 3ss4ssr 3ss4srs 3sr5ssl 3sr5sls 3s4sr 3s4rs 3rs5sls 3rs5lss 3rr6srs 3r5sssl 3r5ssl 3r5sl 3r5lss 4ss4srs 4sr5sls 4s4sr 4s4rs 4rs5sls 4rs5lss 4rr6srs 4r5ssl 4r5sl 4r5lss 5s4sr 5s4rs 5r5sl 6s4sr 6s4rs 6r5sl')
    },
    chain: {
      7: sp('2sr4sl 2hr4rs 2sr5sl 2rr4rs 2sr6sl 2rr5rs 2hr4sl 2hr5sl 2hr6sl 2rs4sr 2rr6rs 2rs6sr 2rh4sr 2rh6sr 2rr4rss 2rr5ssr 2rr5sr 2rr5rss 2rr6ssr 2rr6sr 2rr6rss 3sr4sl 3hr4rs 3sr5sl 3rr5rs 3hr4sl 3hr5sl 3hr6sl 3rs4sr 3rr6rs 3rh4sr 3rh6sr 3rr5ssr 3rr5rss 3rr6sr 4hr4rs 4sr5sl 4hr6sl 4rh4sr 4hr5sl 4rr6rs 4rh6sr 4rr6sr 5sr5sl 5hr5sl 5rr6rs 5rr6sr')
    },
    tail: {
      7: sp('5ssr)ls 5ssr)4s 5ssr)5s 5ssr)6s 5srs)hs 5srs)rs 5srs)ls 5srs)3s 5srs)4s 5srs)5s 5srs)6s 5sr)hs 5sr)hhs 6sr)rrs 5sr)h6s 5sr)rhs 5sr)rrs 5sr)r3s 5sr)r4s 5sr)r5s 5sr)r6s 5sr)ls 5sr)lhs 5sr)l6s 5sr)3s 5sr)4s 5sr)5s 5sr)6s 5rsss)s 5rss)s 5rss)ss 5rss)hs 5rss)ls 5rss)3s 5rss)4s 5rss)5s 5rss)6s 5rs)s 5rs)ss 5rs)shs 5rs)srs 5rs)sls'),
      8: sp('5rs)s6s 5rs)hs 5rs)hss 5rs)hhs 5rs)hrs 5rs)hls 5rs)h3s 5rs)h4s 5rs)h5s 5rs)h6s 5rs)ls 5rs)lss 5rs)lhs 5rs)l3s 5rs)l4s 5rs)l5s 5rs)l6s 5rs)3s 5rs)4s 5rs)5s 5rs)6s 6ssr)ls 6ssr)3s 6ssr)4s 6ssr)5s 6ssr)6s 6srs)hs 6srs)rs 6srs)ls 6srs)3s 6srs)4s 6srs)5s 6srs)6s 6sr)hs 6sr)hhs 6sr)hls 6sr)h6s 6sr)r3s 6sr)r4s 6sr)r5s 6sr)r6s 6sr)3s'),
      9: sp('6sr)4s 6sr)5s 6sr)6s 6rsss)s 6rss)s 6rss)ss 6rss)hs 6rss)ls 6rss)3s 6rss)4s 6rss)5s 6rss)6s 6rs)s 6rs)ss 6rs)shs 6rs)srs 6rs)sls 6rs)s6s 6rs)hs 6rs)hss 6rs)hhs 6rs)hrs 6rs)hls 6rs)h3s 6rs)h4s 6rs)h5s 6rs)h6s 6rs)rhs 6rs)r3s 6rs)r4s 6rs)r5s 6rs)r6s 6rs)ls 6rs)lss 6rs)lhs 6rs)l3s 6rs)l4s 6rs)l5s 6rs)l6s 6rs)3s 6rs)4s 6rs)5s 6rs)6s')
    },
    corner: {
      8: sp('2ss5ssr 2ss5srs 2srs4sr 2srs6sr 2sr4ssl 2sr4sls 2sr4rss 2sr6ssl 2sr6sls 2sr6rss 2s5sr 2rs4ssr 2rs4sls 2rs4lss 2rs6ssr 2rs6sls 2rs6lss 2rr5srs 2r4ssr 2r4rss 2r4sr 2r4rs 2r4ls 2r4lss 2r6sssr 2r6ssr 2r6sr 2r6rs 2r6rss 3ss5ssr 3ss5srs 3sr4ssl 3sr4sls 3s5sr 3s5rs 3rs4ssr 3rr5srs 3r4ssr 3r4sr 3r4rs 3r4rss 3r6ssr 3r6ssl 3r6sr 3r6sl 3r6rs 3r6rss 3r6lss 4ss5ssr 4ss5srs 4s5sr 4r6sr 4rr5srs 4r4rss 4r4rs 4r6ssr 4r6ssl 4r6sl 4r6rs 4r6rss')
    },
    apart: {
      8: sp('2hsh6sr 2hhs6sr 2shh6rs 2shh6sr 2hh6sr 2hsh4rs 2hsh5rs 2hsh6rs 2hhr4rs 2hsr4ls 2hrr4rs 2hrr5rs 2hh4rs 2hh5rs 2hh6rs 2hhs4sr 2hhs4rs 2hhs5sr 2hhs5rs 2hhs6rs 2hhr4sl 2hhr4ls 2hhr5sl 2hhr6sl 2hh4sr 2hh5sr 2hrr6rs 2hrh4sl 2hrh5sl 2hrh6sl 2hr4ls 2hr4lss 2hr5lss 2hr6lss 2rhh5sr 2rhs4sl 2rhh4ls 2rhs5sl 2rhh5ls 2rhs6sl 2rhh6ls 2rhh4sr'),
      9: sp('2rhh4sl 2rhh5sl 2rhh6sr 2rhh6sl 2rhr4sl 2rhr4ls 2rhr5sl 2rhr6sl 2rh4ssl 2rh4sl 2rh5ssl 2rh5sl 2rh6ssl 2rh6sl 2rrh4sr 2rrh5sr 2rrh6sr 3hsh4rs 3hsh5rs 3hhr4rs 3hsr4ls 3hrr5rs 3hh4rs 3hh5rs 3hhs4rs 3hhs5sr 3hhs5rs 3hhr4sl 3hhr4ls 3hhr5sl 3hhr6sl 3hh4sr 3hh5sr 3hrr6rs 3hrh4sl 3hrh5sl 3hrh6sl 3hr4ls 3hr4lss 3hr5lss 3hr6lss 3rhs4sl'),
      10: sp('3rhh4ls 3rhs5sl 3rhh5ls 3rhs6sl 3rhh6ls 3rhh4sr 3rhh4sl 3rhh5sl 3rhh6sr 3rhh6sl 3rhr5sl 3rhr6sl 3rh4ssl 3rh4sl 3rh5ssl 3rh5sl 3rh6ssl 3rh6sl 3rrh6sr 4shh5sr 4hh5sr 4hh4rs 4hh5rs 4hhs5rs 4hhr4ls 4hhr5sl 4hh4sr 4hrr6rs 4hrh5sl 4hr4ls 4hr4lss 4hr6lss 4rhh5ls 4rhh4sl 4rhh6sl 4rhr6sl 4rh4ssl 4rh4sl 4rh5sl 4rh6ssl 4rh6sl 4rrh6sr')
    },
    longer: {
      8: sp('3grs 3gsr 3rgs 3srg 4grs 4gsr 4rgs 4srg 5grs 5gsr 5rgs 5srg 3grsr 3rgrs 3rsrg 3srgr 3grsl 3rgls 3rslg 3srgl 4grsr 4rgrs 4rsrg 4srgr 3grss 3gsrs 3gssr 3rgss 3srgs 3ssrg 4grss 4gsrs 4gssr 4rgss 4srgs 4ssrg 5ssrg 3grsll 3rglsr 3rgrsr 3rrgls 3rrslg 3rslgr'),
      9: sp('3rsrgr 3srgll 3srsrg 3rgsrs 3rsrgs 3srgsr 3grssr 3rgrss 3rssrg 3srgrs 3ssrgr 4grsll 4rglsr 4rgrsr 4rrgls 4rrslg 4rslgr 4rsrgr 4srgll 3grsls 3gsrsl 3rgsls 3rslgs 3srgsl 3srslg 4rgsrs 4rsrgs 4srgsr 3gsrss 3gssrs 3gsssr 3srgss 3ssrgs 3sssrg 4grssr 4rgrss 4rssrg 4srgrs 4ssrgr 5grsll 5rglsr 5rgrsr 5rrgls'),
      10: sp('5rrslg 5rslgr 5rsrgr 5srgll 4ssrgs 4sssrg 3grslsr 3grsrsl 3rglsrs 3rgrsls 3rslgls 3rslgrs 3rslslg 3rslsrg 3rsrgls 3rsrslg 3srglsl 3srglsr 3srgrsl 3srslgl 3srslgr 3srsrgl 3ssrgss 3sssrgs 4grslsr 4grsrsl 4rglsrs 4rgrsls 4rslgls 4rslgrs 4rslslg 4rslsrg 4rsrgls 4rsrslg 4srglsl 4srglsr 4srgrsl 4srslgl 4srslgr 4srsrgl 5rslslg 5rsrgls 5srglsr 5srsrgl')
    },
    overlap: {
      9: sp('2sr4ssr 2sr4srs 2sr6srs 2s4sssr 2s4ssr 2s4ssrs 2s4srs 2s4srss 2s5sssr 2s5ssr 2s5ssrs 2s5srs 2s5srss 2s6srs 2rs4rss 2rs5rss 2rs6rss 2r4ssrs 2r4ssls 2r4srs 2r4srss 2r4sls 2r4slss 2r5ssls 2r5sls 2r5slss 2r6ssrs 2r6srs 2r6srss 3sr4ssr 3sr4srs 3sr6ssr 3sr6srs 3s4sssr 3s4ssr 3s4ssrs 3s4srs 3s4srss 3s5sssr 3s5ssr 3s5ssrs 3s5srs 3s5srss 3rs4rss 3rs6rss 3r4srs 3r5ssls 3r5sls 3r5slss 3r6srs 3r6sls')
    },
    hash: {
      9: sp('2s2s3rs 2s2r4rs 2s2r5sl 2s2r6sl 2s2r6rs 2s3s3sr 2s3s3rs 2s3s5sr 2s3s5rs 2s3r2sr 2s3r2rs 2s3r4sl 2s3r4rs 2s3r5sl 2s3r6sr 2s3r6sl 2s3r6rs 2s4s3sr 3s2r5rs 2s4s5sr 2s4r6sr 2s4r2sr 2s4r2rs 2s4r3sl 2s4r5sl 2s4r6rs 2s5s5sr 2s5s5rs 2s5r2sr 2s5r2sl 2s6r6sr 2s6r2sr 2s6r2rs 2s6r6rs 2r2s4sr 2r2s4sl 2r2r5ls 2r2s5sr 2r2r6ls 2r2s6sr 2r2s6sl 2r2r5sl 2r2r6sl 2r3s3sr 2r3s3sl 2r3s4sr 2r3s4sl 2r3s4rs 2r3r5ls 2r3s5sr 2r3s5sl 2r3s5rs 2r3r6ls 2r3s6sr 2r3s6sl 2r3r2rs 2r3r5sl 2r4s3sr 2r3l2sl 2r3l2ls'),
      10: sp('2r3l3ls 2r3l5sr 2r3l6sr 2r3l6sl 2r3l6ls 2r4s4sr 2r4s4sl 2r4s4rs 2r4r5ls 2r4s5sr 2r4s5sl 2r4r2rs 2r4r5sl 2r4l3sl 2r4l3ls 2r4l5sr 2r5sr3s 2r5sl3s 2r5s3sr 2r5s4rs 2r5s5sl 2r5r6ls 2r5r2sr 2r5r6sr 2r6s3sr 2r5l3sl 2r5l3ls 2r5l5sr 2r6sr3s 2r6sl3s 2r6s5sl 2r6r2rs 3ss5r3s 3s2r5sl 3s3s3sr 3s3s3rs 3s3s5sr 3s3s5rs 3s3r2sr 3s3r2rs 3s3r4sl 3s3r4rs 3s3r5sl 3s3r6sl 3s3r6rs 3s4s3sr 4s2r5rs 3s4s5sr 3s4r2sr 3s4r2rs 3s4r3sl 3s4r6rs 3s5sr3s 3s5s5sr 3s5s5rs 3s5r2sr 3s5r2sl 3s5r3s 3s5r4s 3s5r6rs'),
      11: sp('3rs6r3s 3r2s4sl 3r2r5ls 3r2r6ls 3r2r5sl 3r2r6sl 3r3s3sl 3r3s4sr 3r3s4sl 3r3s4rs 3r3r5ls 3r3s5sr 3r3s5rs 3r3s6sr 3r3s6sl 3r3r5sl 3r3l2sl 3r3l2ls 3r3l3sl 3r3l3ls 3r3l5sr 3r3l6sr 3r3l6sl 3r3l6ls 3r4s3sr 3r4s4sr 3r4s4rs 3r4r5ls 3r4s5sr 3r4r6sr 3r4r2rs 3r4r5sl 3r4r6rs 3r4l3sl 3r4l3ls 3r4l5sr 3r5s3sr 3r5s4rs 3r5s5sl 3r5r6ls 3r5r2sr 3r5r6sr 3r5r6rs 3r5l3sl 3r5l3ls 3r5l5sr 3r6s3sr 3r6s5sr 3r6s5sl 3r6r6sr 3r6l6sl 3r6r2sr 3r6r2rs 3r6r6rs 3r6l2sl 4ss5r3s 4s2r5sl 4s4s3sr 5s2r5rs 4s4s5sr'),
      12: sp('4s4r2sr 4s4r2rs 4s4r3sl 4s4r6rs 4s5sr3s 4s5r2sr 4s5r3s 4s5r4s 4rs4r3s 4rs6r3s 4r2r5ls 4r2r6ls 4r3s3sl 4r3r5ls 4r3s5sr 4r3s5rs 4r3l2sl 4r3l2ls 4r3l3sl 4r3l3ls 4r3l6sr 4r3l6sl 4r3l6ls 4r4s3sr 4r4s4rs 4r4s5sr 4r4r2rs 4r4l3sl 4r4l3ls 4r4l5sr 4r5s4rs 4r5s5sl 4r5r6ls 4r5r2sr 4r5r6sr 4r5r6rs 4r5l3sl 4r5l3ls 4r5l5sr 4r6s3sr 4r6s5sr 4r6s5sl 4r6r6rs 4r6r2rs 4r6l2sl 5s4s3sr 6s2r5rs 5s4s5sr 5s4r6sr 5s4r2sr 5s4r2rs 5s4r3sl 5s4r6rs 6s4s3sr 6s4r4rs 6s4s5sr 6s4r6sr 6s4r2sr 6s4r2rs 6s4r3sl')
    },
    knot: {
      10: sp('22gr 22rg 23gr 23rg 33gr 33rg 24gr 24rg 2r2gr 2r2rg 3r2gr 3r2rg 2s2rg 3r2gl 22grs 22gsr 2r3gr 2r3rg 2r3gl 2r3lg 4r2gl 2s3gr 2s3rg 23grs 23gsr 23rgs 23srg 2r4gr 2r4rg 3s3gr 2r4gl 2r4lg 3s3rg 2s4rg 33grs 33gsr 33rgs 33srg 2r2rgr 2rr2gl 2s2rgr 3r2gll 3r2rgr 22srgr 2r2gsr 2r2rgs 2rs2lg 2sr2gl 2sr2gr'),
      11: sp('22grsr 22rgrs 2r2srg 3rr2gl 3s2rgr 22grsl 22rgls 22rslg 22srgl 2r2gls 2r2grs 2r2gsl 2r2slg 2ss2rg 3sr2gr 32srgr 3r2gsr 3r2rgs 2rr3gl 2rr3lg 2rs3gr 32grsr 32rgrs 3rs2lg 3sr2gl 4rr2gl 4s2rgr 23rgrs 23rsrg 23srgr 3r2srg 22grss 22gsrs 22gssr 22rgss 2rs3lg 2rs3rg 2sr3gl 2sr3gr 2sr3lg 42srgr 3r2gls 3r2grs 3r2gsl 3r2slg 42grsr 42rgrs 5s2rgr 2ss3gr 2ss3rg 4r2srg 4sr2gl 3rs3gr 52srgr'),
      12: sp('2r3gls 2r3grs 2r3gsl 2r3lgs 2r3slg 2r3srg 2s3gsr 3rr3gl 3rr3lg 52grsr 52rgrs 2s3grs 2s3srg 2ss4gr 2rr4gl 2rr4lg 2rs4gr 3ss3gr 4r2gls 4r2gsl 62srgr 2sr4gl 3rs3rg 3sr3gr 62grsr 62rgrs 2rs4gl 2rs4rg 2sr4gr 2sr4lg 23grss 23gsrs 23gssr 23rgss 23srgs 23ssrg 2ss4rg 3ss3rg 3s3grs 3s3gsr 3ss4gr 2r4gls 3r3srg 4rs3rg 4sr3gr 3rs4gr 2s4grs 2s4gsr 2ss5gr 3sr4gl 2rs5rg 2sr5gr 33srgs 33ssrg 2ss6gr')
    },
    nine: {
      11: sp('4s4sssr 4s4ssr 4s4ssrs 4s4srs 4s4srss 4s5sssr 4s5ssr 4s5ssrs 4s5srs 4s5srss 4rs6rss 4r4srs 4r5sls 4r6srs 4r6sls 5s4sssr 5s4ssr 5s4ssrs 5s4srs 5s4srss 6s4sssr 6s4ssr 6s4ssrs 6s4srs 6s4srss')
    },
    ring: {
      12: sp('3ssh4rs 3sss5sr 3ssh5rs 3ssr4sl 3ssr4ls 3ssr5sl 3srr5rs 3ss4sr 3sh4rs 3ss5sr 3srs5sl 3srr6rs 3sr4ls 3sr4lss 3sr5lss 3sr6lss 3hss5sr 3hsr4sl 3hsr5sl 3hs4sr 3hrs5sl 3hrs6sl 3rss4sr 3rss4sl 3rss5sl 3rsh5ls 3rss6sl 3rsh6ls 3rsr5sl 3rsr6sl 3rs4sl 3rs5ssl 3rs5sl 3rs6ssl 3rs6sl 3rhs4sr 3rrs6sr 4hss5sr 4ssh5rs 4ssr4ls 4ss4sr 4sh4rs 4hs5sr 4sh5rs 4srs5sl 4srr6rs 4sr4ls 4sr4lss 4sr6lss 4hsr5sl 4hrs5sl 4rss4sl 4rsh5ls 4rss6sl 4rsr6sl 4rs4ssl 4rs4sl 4rs5sl 4rs6ssl 4rs6sl')
    },
    fence: {
      11: sp('3ss4shr 3ss4srh 3ss4hsr 3ss4hrs 3ss4rsh 3ss4rhs 3s4sshr 3s4ssrh 3s4shsr 3s4shr 3s4shrs 3s4srsh 3s4srh 3s4srhs 3s4hssr 3s4hsr 3s4hsrs 3s4hrs 3s4hrss 3s4rssh 3s4rsh 3s4rshs 3s4rhs 3s4rhss 4ss4srh 4ss4hrs 4ss4rsh 4ss4rhs 4s4sshr 4s4ssrh 4s4shsr 4s4shr 4s4shrs 4s4srsh 4s4srh 4s4srhs 4s4hssr 4s4hsr 4s4hsrs 4s4hrs 4s4hrss'),
      12: sp('4s4rssh 4s4rsh 4s4rshs 4s4rhs 4s4rhss 5s4sshr 5s4ssrh 5s4shsr 5s4shr 5s4shrs 5s4srsh 5s4srh 5s4srhs 5s4hssr 5s4hsr 5s4hsrs 5s4hrs 5s4hrss 5s4rssh 5s4rsh 5s4rshs 5s4rhs 5s4rhss 6s4sshr 6s4ssrh 6s4shsr 6s4shr 6s4shrs 6s4srsh 6s4srh 6s4srhs 6s4hssr 6s4hsr 6s4hsrs 6s4hrs 6s4hrss 6s4rssh 6s4rsh 6s4rshs 6s4rhs 6s4rhss')
    }
  };
  const HELDROWS = {
    mirror: {
      4: sp('5msr 2msrs 3mrss 3mssr 4mrss 4mssr 5mrss 5mssr 4hmrs 4mrhs 4mrsh 4msrh 5hmrs 5mrhs 5mrsh 5msrh 2m2rs 2m3rs 2m3sr 3m2rs 3m2sr 4m2rs 33mrs 33msr 3m3sr 3mr3s 3m5rs 3m5sr 5m2sr 3mr4s 6m2sr 2mrsls 2mssrs 3mrsls 4mrsls 4msrsl 3mssrs 3msssr 5msrsl 6mrsls 2r3mls 2r3msr 2mr3sr 2ms2sr 2r3msl 2r4mls 3r3mls'),
      5: sp('2m2rss 2m2srs 2mr5sr 2msr3s 2r4msl 2s3mrs 2r5mls 2r5msr 3mr3sr 3ms2sr 3r3msl 4r3mls 2msr4s 2r5msl 2s4mrs 3r4mls 3r4msr 2r6msr 5r3mls 2m3rss 2m3srs 2r6lms 2r6msl 3m2srs 3m2ssr 3msr3s 3r4msl 3s3msr 4mr3sr 4ms2sr 4r3msl 4r4mls 3r5mls 3r5msr 6r3msr 2m4srs 3r5lms 3r5msl 5mr3sr 4m2rss 4m2srs 4r5msr 3m3rss 3m3ssr 6mr3ls 6ms2sr 3m5rss 3m5ssr'),
      6: sp('2mrslss 2mrsrss 2mrssrs 2msrssl 2mssrss 2msssrs 3mrsrss 3mrssls 3msrssl 3msrssr 3msssrs 4mrslss 4mrssls 4mrssrs 4msrssr 4mssrsl 5mrssls 5msrssl 6mrssls 6msrssl 2mrs2sl 2rr3lms 3ms2rsr 2mrs3sl 3mrs2sl 2mr2srs 2mr2ssr 2mrsl3s 2mrsr3s 2msr3ls 2mss2sr 2r2msrs 2rs3mls 2s3mrsr 2sr3lms 4ms2rsr 2rs4msr 3m3rsll 3msr2sl 3rr3msl 4mrs2sl 2mrs5sr 2mrs6sr 2mrsr4s 2ms2rss 2ms2ssr 2ms4rsl 2mss3sr 2mssr3s 2r3mssr'),
      7: sp('2rr5msl 2rs4mls 2s2mrss 2s2msrs 2sr4lms 2sr4msl 2ss3msr 3mrs3sl 5ms2rsr 2mss4sr 2mss6sr 2rs5msr 5mrs2sl 2m2ssrs 2m2sssr 2mr3sls 2mr3srs 2mrsr5s 2ms5rsl 2r3msls 2r3msrs 2rs5mls 2rs5msl 2sr5msl 2ss4mrs 3mr2sls 3mrs3sr 3mrsl3s 3ms3rsl 3msr3ls 3r2msls 3r2msrs 3rs3msl 3s3mrsr 3sr3msl 4msr2sl 4rr3msl 6ms2rsr 3rs4msr 4rs3msr 6mrs2sl 2ms3rss 2ms3srs 2ms6rsl 2r4mlss 2rs6lms 2rs6mls 2sr6lms 2sr6msl 3r3mlss'),
      8: sp('4mrs4sl 4msr4sl 3mrs6sr 3mrsr4s 3ms2srs 3ms2ssr 3rr5lms 3rr5msl 3rs4msl 3sr4lms 5msr2sl 5rr3lms 24msrsl 2m4rsls 2mr5lss 2mr5ssr 2ms5ssr 2r4lmss 2r4msrs 2r4mssl 3mss5sr 3mss6sr 4mr2sls 4mr2srs 4mrsr3s 4msr3ls 4mss2sr 4sr3msl 5mrs3sl 3mr3sls 3mr3srs 5msr4sl 2m3srss 2m3sssr 33mrsls 3m2srss 3m2ssrs 3mr3lss 3mr3ssr 3ms5rsl 3r3msls 3rs5mls 3sr5msl 4r3mssr 6msr2sl 6rr3msl 6mrs3sl 4mrs5sr 4mrsr4s 4ms2srs'),
      9: sp('4ms4rsl 4rr5lms 4rs4mls 4rs4msl 4sr4msl 5mr2sls 5mrs3sr 5mrsr3s 5msr3ls 5mss2sr 6msr4sl 2m4ssrs 3mrsr6s 3ms3srs 3ms3ssr 3ms6rsl 4mss4sr 3mr5sls 3mr5srs 4mr3srs 3ms5ssr 3mr5ssr 4mr3lss 4mrsr5s 4ms5rsl 6mrsr3s 6msr3ls 6mss2sr 5mrsr4s 5ms4rsl 5mss3sr 5rr5lms 4ms4ssr 5mr3sls 4mr5sls 4mr5srs 4ms3rss 4ms3srs 5mrsr5s 6mrsr4s 6ms4rsl 6rr5msl 5ms4ssr 6mr3srs 5mr5sls 5mrsr6s 5ms6rsl 6ms4ssr 6ms5rsl 6mr5srs')
    },
    ink: {
      3: sp('3is 3si 4is 4si 5is 5si 6is 6si 3irs 3isr 3rsi 3sir 2iss 2sis 2ssi 4irs 4isr 4rsi 4sir 3iss 3sis 3ssi 4iss 4sis 4ssi'),
      4: sp('3his 3hsi 3ish 3shi 4his 4hsi 4ish 4shi 2i3s 24is 24si 2i4s 33is 33si 3i3s 2irss 2isrs 2issr 2rsis 2rssi 2sirs 2sisr 2srsi 2ssir 2siss 2ssis 2sssi 3irss 3isrs 3issr 3rsis 3rssi 3sirs 3sisr 3srsi 3ssir 4irss 4isrs 4issr 4rsis 4rssi 4sirs 4sisr 4srsi 4ssir 3siss 3ssis 3sssi 3hirs 3hisr'),
      5: sp('3hsir 3irhs 3irsh 3ishr 3isrh 3rhsi 3rshi 3shir 3sirh 2hiss 2hsis 2hssi 2ishs 2issh 2shis 2shsi 2sish 2sshi 4hirs 4hisr 4hrsi 4hsir 4irhs 4irsh 4ishr 4isrh 4rhsi 4rshi 4shir 4sirh 3hiss 3hsis 3hssi 3ishs 3issh 3shis 3shsi 3sish 3sshi 2i2rs 2i2sr 2r2is 2r2si 2ir3s 2r3is 2r3si 2s2si 3r2is 3r2si 2ir4s'),
      6: sp('2r4si 2s3si 2si3s 4r2is 4r2si 3ir3s 3r3is 3r3si 3s2si 2ir5s 2r5is 2r5si 3ir4s 3r4is 3r4si 4ir3s 4r3is 4r3si 3ir5s 3r5is 3r5si 4ir4s 4r4is 4r4si 4ir5s 4r5si 2irsls 2isrsl 2rsils 2rsirs 2rslsi 2rsrsi 2sirsl 2sirsr 2srsil 2srsir 2isrss 2issrs 2isssr 2rsiss 2rssis 2rsssi 2sirss 2sisrs 2sissr 2srsis 2srssi 2ssirs 2ssisr 2ssrsi'),
      7: sp('3irsls 3isrsl 3rsils 3rslsi 3sirsl 3srsil 2ssiss 2sssis 4irsls 4isrsl 4rsils 4rslsi 4sirsl 4srsil 3isrss 3issrs 3isssr 3rsiss 3rssis 3rsssi 3sirss 3sisrs 3sissr 3srsis 3srssi 3ssirs 3ssisr 3ssrsi 3sssir 2h2is 2h2si 2i2hs 2i2sh 5irsls 5isrsl 5rsils 5rslsi 5sirsl 5srsil 2h3is 2h3si 2hi3s 3h2is 3h2si 4isrss 4issrs 4isssr 4rsiss 4rssis 4rsssi'),
      8: sp('4sisrs 4sissr 4srsis 4srssi 4ssirs 4ssisr 4ssrsi 4sssir 2r2isl 2r2sil 2ir3ls 2ir3sl 2is2sr 2r3ils 2r3isl 2r3lsi 2rs2si 2s2irs 2s2isr 2s2rsi 2s2sir 2si2rs 2si2sr 2sr2is 2sr2si 3r2isl 3r2sil 2s3irs 2si3rs 2i2rss 2i2srs 2i2ssr 2is3sr 2isr3s 2r2iss 2r2sis 2r2ssi 2rs3si 2rsi3s 2s3isr 2s3sir 2s4sir 2s5sir 2si3sr 2sir3s 2sr3is 2sr3si 2ss2si 4r2isl 3rs2si'),
      9: sp('3sr2si 2isr4s 2rs4si 2rsi4s 2sir4s 2sr4is 2sr4si 3is3sr 3s3irs 3s3sir 3si3rs 3s4sir 2isr5s 2sir5s 2sr5is 2sr5si 3isr3s 3r2iss 3r2sis 3r2ssi 3rs3si 3rsi3s 3sir3s 3sr3is 3sr3si 4sr2is 4sr2si 4s4sir 3isr4s 3rs4si 3rsi4s 3sir4s 3sr4is 3sr4si 4isr3s 4r2iss 4r2sis 4r2ssi 4rs3si 4rsi3s 4sir3s 4sr3is 4sr3si 5s4sir 4isr4s 4rs4si 4rsi4s 4sir4s 4sr4is 4sr4si')
    },
    honeycomb: {
      3: sp('3rs 3sr 4rs 4sr 5rs 5sr 6rs 6sr 3rrs 3rsr 3srr 2rss 2srs 2ssr 3rss 3srs 3ssr 4rss 4srs 4ssr 5rss 5srs 5ssr 6rss 6srs 6ssr 2rrss 2rsls 2rssr 2srrs 2srsl 2ssrr 2srss 2ssrs 2sssr 3rrss 3rsls 3rssr 3srrs 3srsl 3ssrr 4rsls 4srsl 5rsls 5srsl'),
      4: sp('2r2rs 2r2sr 2r3ls 2r3rs 2r3sl 2r3sr 2rr3s 2s2sr 2r4ls 2r4rs 2r4sl 2r4sr 2rr4s 2s3sr 3r3ls 3r3rs 3r3sl 3rr3s 3s2sr 2r5ls 2r5rs 2r5sl 2r5sr 2rr5s 2s4sr 3r4sr 2r6ls 2r6rs 2s5sr 3rr4s 2s6sr 3r5ls 3r5rs 3r5sl 3rr5s 3s4sr 3r6ls 3r6rs 3r6sl 3r6sr 3s5sr 3s6sr 4r5rs 4r5sr 2rrsls 2rslls 2rslsr 2rsrrs 2srrsl 2srrsr'),
      5: sp('2srsrr 4s6sr 5r5sr 2rslss 2rsrss 2rssls 2rssrs 2rsssr 2srrss 2srsls 2srssl 2srssr 2ssrrs 2sssrr 3rrsls 3rslls 3rslsr 3srrsl 3srsll 2sssrs 4rrsls 4rslls 4rslsr 4srrsl 4srsll 3rsrss 3rssrs 3rsssr 3srrss 3srsls 3srssr 3ssrrs 3ssrsl 3sssrr 5rrsls 5rslls 5rslsr 5srrsl 6r5sr 6rslsr 2r2rrs 2r2rsr 2r2srr 2rr2rs 2rr2sr 2srs3l 2r2sll 3r2rrs 3r2rsr 3r2srr'),
      6: sp('2r3lsl 2r3rrs 2r3rsr 2rr3rs 2rr3sr 2rr3ls 2rr3sl 2rs2sr 2s2rrs 2s2rsr 2s2srr 2sr2rs 2sr2sl 2rr4sr 2s3srr 2s4srr 3r3lls 3r3rrs 3r3rsr 3rr3rs 3rr3sr 2r2rss 2r2sls 2r2srs 2r2ssl 2rr4ls 2rr4sl 2rs3sl 2rs3sr 2rsl3s 2rsr3s 2s3rsr 2s4rsr 2sr3ls 2sr3rs 2sr3sl 2srr3s 2ss2sr 2rr5sr 3rr3ls 3rr3sl 3s2rrs 3s2rsr 3s2srr 3sr2sl 4r3lls 4r3lsl 4r3rsr 4r3srr 4rr3rs'),
      7: sp('2rr5ls 2rr5sl 2rs4sl 2rs4sr 2rsr4s 2s2rss 2s2srs 2s2ssr 2sr4ls 2sr4rs 2sr4sl 2srr4s 2ss3sr 3s3srr 2rr6ls 2rr6sl 2sr5rs 2sr5sl 5r3lls 5r3lsl 5r3sll 5rr3rs 5rr3sr 2r3rss 2r3srs 2rs5sl 2rs5sr 2sr5ls 2sr6sl 2ss4sr 3rr4ls 3rr4sl 3rs3sl 3rs3sr 3rsr3s 3s3rsr 3s4rsr 3sr3ls 3sr3sl 3srr3s 3ss2sr 4rr3sl 6r3lls 6rr3rs 6rr3sr 3rr5rs 3rr5sr 4rr4sr 4s3srr 2rs6sl'),
      8: sp('2s3rss 2s3srs 2s3ssr 2sr6ls 2sr6rs 2ss5sr 2ss6sr 3rr6sl 3rsr4s 3s2rss 3s2srs 3s2ssr 3srr4s 2r4rss 2r4sls 2r4srs 3sr5rs 4s3rsr 5s3srr 2s4rss 2s4srs 2s4ssr 3rs5sr 3sr6sl 4rr5rs 3r3rss 3r3srs 3r3ssr 3rs5sl 3ss4sr 6s3srr 2r5sls 2r5srs 2r5ssl 2r5ssr 5s3rsr 2s5rss 2s5srs 4sr5rs 5rr5sr 3ss6sr 4sr6sl 2s6ssr 3s4rss 3s4srs 3s4ssr 6s3rsr 5sr6sl 3r5ssr 3s6ssr')
    }
  };
  const TRAY = { first: 'srl', x: 'srlx', b: 'shrlx)', g: 'shrlx)g' };
  /* The row somebody lays first. a: the right one */
  const lap = a => +(a.match(/\d/) || [4])[0], unit = a => /ss/.test(a) || /[2-6]s/.test(a) ? 'ss' : 's', inside = a => a.replace(/([2-6].*)[2-6]/, '$1'), slips = a => [inside(a), a.replace(/[2-6]/, ''), a.replace(/[rl]/, c => c === 'r' ? 'l' : 'r'), a.slice(0, -1)];
  const QUICK = {
    walk: a => [a.replace(/r/g, 'l')], yours: a => [a.replace(/[rl]/g, c => c === 'r' ? 'l' : 'r')], square: a => [a.replace(/r/g, 'l')], stairs: a => [a.replace(/l/g, ''), a.replace(/l/g, 'r')], once: a => [a.replace(/^([^2-6]*)([2-6])/, '$2$1')], dashes: a => [a.replace(/h/g, 's')], gaps: a => [a.replace(/h/g, ''), a.replace(/h/g, 's')], eight: a => [a.slice(1), a.replace(/[2-6]s/, 's')],
    bigger: a => [cut(a)], tail: a => [a.replace(/[56]/, '4')], longer: a => [a.replace(/g/g, 's')], knot: a => [a.slice(1)], nine: () => ['4r3s', '4r4s'], fence: a => [`${lap(a)}4sr`, `${lap(a)}4rs`]
  };
  for (const k of ['rows', 'corner', 'chain', 'apart', 'overlap', 'ring']) QUICK[k] = a => [`${lap(a)}4${unit(a)}r`, `${lap(a)}4r${unit(a)}`];
  /* Why it works, after the row in words. */
  const inner = a => { const m = a.match(/[2-6].*?([2-6])/); return m ? +m[1] : 0; };
  const SQUARES = a => ({ 4: 'Four laps close a square, then the pen moves on to the next one.', 5: 'Four laps close a square, the fifth leads to the next one.', 6: 'Four laps close a square, two more lead to the next one.' })[inner(a)];
  const WHY = {
    walk: () => 'A turn happens on the spot and draws nothing.', yours: () => 'Right and left are seen from the pen.', square: () => 'Each lap ends a quarter turn further.', stairs: () => 'After each lap the pen looks the way it looked before.', once: () => 'What stands in front of the frame is done only once.', dashes: () => 'A hop is a step without a line.', gaps: () => 'Where the pen hops, a gap stays.', eight: () => 'A repeat inside a repeat multiplies.',
    bigger: () => 'What stands behind the end card comes once in every lap.', plus: () => 'The pen walks back over its own line, and that costs nothing.', comb: () => 'Each arm is drawn there and back.', outline: () => 'Each lap draws one piece of the edge.', oblong: () => 'Each lap draws half of the way round.',
    tail: a => `Four laps close the ${/ss/.test(a.split(')')[0]) ? 'big ' : ''}square; the pen goes on to where the tail begins.`, longer: () => 'The grow card draws one step more in every lap.', knot: () => 'In every new round the grow card starts with one step again.',
    hash: () => 'Three repeats, one inside the other: their numbers multiply.', nine: () => 'The laps overlap, and the small fields are what they leave.', fence: () => 'One lap alone looks odd. The next ones fill its gaps.', rows: SQUARES, corner: SQUARES, chain: SQUARES, apart: SQUARES, overlap: SQUARES, ring: SQUARES
  };
  const ideas = {
    walk: { say: 'The pen does one card after the other. A turn draws nothing.', win: 'Card after card, and the picture is there.', dirs: [0, 3] },
    yours: { say: 'Right is the pen’s right, not yours. When it looks down, that is your left.', win: 'Right and left are the pen’s, not yours.', smile: true, dirs: [1, 2] },
    square: { say: 'Each lap draws the same piece and ends a quarter turn further.', win: 'One piece and one turn are enough.' },
    stairs: { say: 'After each lap the pen has to look the way it looked before, or the next lap goes somewhere else.', win: 'Turn there, turn back, go on.', smile: true },
    once: { say: 'What comes only once stands in front of the frame.', win: 'First once, then again and again.' },
    dashes: { say: 'Say one piece and say how often. A hop is a step without a line.', win: 'One piece, said once.', smile: true },
    gaps: { say: 'The gap belongs to the piece: it comes back with every lap.', win: 'The gap goes round with it.' },
    eight: { say: 'A repeat inside a repeat multiplies.', win: 'So many times so many.' },
    bigger: { say: 'A side is many steps, and the turn comes once: the end card says where the inner repeat stops.', win: 'The end card holds the turn back.', first: 'end' },
    plus: { say: 'Walk back over your own line: a line drawn twice costs nothing.', win: 'There and back, and on to the next one.' },
    comb: { say: 'An arm is there and back, and then the pen goes on to the next one.', win: 'Some lines were drawn twice. Nobody sees it.' },
    outline: { say: 'A long edge with many corners can be one small piece, again and again.', win: 'All those corners, and only one piece.', smile: true },
    oblong: { say: 'Half of the way round, and then the same half again.', win: 'Two halves, and both are the same.' },
    rows: { say: 'It looks like some squares. Where does the pen stand when one is finished?', win: 'Each lap hands over to the next one.' },
    corner: { say: 'The next square lies round the corner: each lap has to end looking the new way.', win: 'Each lap handed over round the corner.' },
    chain: { say: 'Squares that touch only at a corner: the way from one to the next is the puzzle.', win: 'A whole chain out of one lap.', smile: true },
    tail: { say: 'After four laps the pen is home again. Go round on until it stands where the tail begins.', win: 'Once round, and on to the right corner.', first: 'end', law: { id: 'round', holds: [1, 0, 0, 0], breaks: { 1: 'Each lap starts where the last one ended.', 2: 'It ends at the tail, not where it began.', 3: 'Four laps are a round here.' } } },
    apart: { say: 'Squares that don’t touch: the hop between them can lie on a line, or in the air.', win: 'The pen hopped, and the next one stands apart.', smile: true },
    overlap: { say: 'Squares that lie across each other: look for the place where one ends and the next begins.', win: 'Every square starts on the one before.' },
    longer: { say: 'The grow card draws as many steps as the lap has its number.', win: 'Every lap draws one step more than the last.', first: 'grow' },
    knot: { say: 'Count inside a repeat, and the count starts again in every round.', win: 'The count starts again in every round.', first: 'grow', smile: true },
    hash: { say: 'A whole grid can be one small walk: a repeat inside a repeat inside a repeat.', win: 'Three repeats, one inside the other.' },
    nine: { say: 'Many small fields can be a few big squares that overlap.', win: 'Nobody drew the small fields. They were left over.' },
    ring: { say: 'Squares and the lines between them: one lap does both.', win: 'A square and the way to the next one, again and again.' },
    fence: { say: 'One lap alone looks like nothing. The laps fill each other’s gaps.', win: 'One lap looked odd. All of them make a fence.' }
  };
  for (const [id, o] of Object.entries(ideas)) {
    const L = Object.keys(ROWS[id]).map(Number), grow = id === 'longer' || id === 'knot', low = Math.min(...L) < 4;
    P.ideas.push(Object.assign({ id, lv: [Math.min(...L), Math.max(...L)], say: o.say }, o.smile ? { smile: true } : {}, o.law ? { law: o.law } : {}, {
      draw(r, lv) { const a = r.pick(ROWS[id][lv]); return P.build(r, { answer: a, quick: QUICK[id] ? QUICK[id](a).concat(slips(a)) : slips(a), tray: grow ? TRAY.g : lv < 3 ? TRAY.first : lv < 4 ? TRAY.x : TRAY.b, why: b => `${tell(b)}. ${WHY[id](a)}`, win: o.win, law: !!o.law, along: lv < 4, lap: LOOK[id][0] === 'lap', dirs: o.dirs, ask: low && lv === 4 ? 'From here on the pen waits for you. Make it draw this picture.' : null }); }
    }));
  }

  /* ================= held back for measuring: a card or a paper that no idea above uses ================= */
  const HELD = {
    mirror: { tray: 'shrlxm', say: 'The mirror card: from here on right means left. Inside a lap it makes every second lap the other way round.', win: 'Every second lap ran in the mirror.', quick: a => [a.replace('m', '')], why: () => 'The mirror card makes every second lap the other way round.' },
    ink: { tray: 'shrlxi', say: 'The ink card changes the ink: once in a lap, and every lap gets the other one.', win: 'The ink changed and changed back.', quick: a => [a.replace('i', '')], why: () => 'The ink card changes the ink, and the next one changes it back.' },
    honeycomb: { tray: 'shrlx', tri: true, say: 'On paper of triangles a turn is a sixth of the way round, so a cell has six sides.', win: 'Six turns make a round here.', quick: a => [a.replace(/6/g, '4'), inside(a)], why: () => 'Each turn is a sixth of the way round.' }
  };
  for (const [id, o] of Object.entries(HELD)) { o.rows = HELDROWS[id]; const L = Object.keys(o.rows).map(Number); o.lv = [Math.min(...L), Math.max(...L)]; P.ideas.push({ id, lv: o.lv, held: true, say: o.say, draw(r, lv) { const a = r.pick(o.rows[lv]); return P.build(r, { answer: a, quick: o.quick(a).concat(slips(a)), tray: lv < 4 ? o.tray.replace('h', '') : o.tray, tri: o.tri, lap: LOOK[id][0] === 'lap', why: b => `${tell(b)}. ${o.why()}`, win: o.win, ask: lv < 4 ? 'Make the pen draw this picture. Here it waits for “Draw”.' : null }); } }); }
  P.ROWS = ROWS; P.HELD = HELD;

  /* ================= the guided puzzles ================= */
  const fixed = (o, D) => Object.assign({ ask: 'Make the pen draw this picture.', trap: null, law: null, d: 0.2 }, o, { data: Object.assign({ w: 6, h: 4, tri: false, look: null }, D, { max: o.answer.length }) });
  const linesOf = (pen, a, tri) => [...new Set(P.walk({ w: 6, h: 4, tri: !!tri, pen }, a).filter(m => m.line).map(m => m.line))].sort(), make = (o, pen, D) => fixed(o, Object.assign({ pen, lines: linesOf(pen, o.answer, D.tri) }, D));
  const CUT = { w: 4, h: 4, still: true }, along = Object.assign({ along: true, tray: TRAY.x }, CUT);
  P.controls = () => make({ answer: 'srs', level: 1, sister: 'walk', guide: [{ say: 'The arrow is your pen. It looks to the right, along the grey line. Tap “step”.', at: 'c-s' }, { say: 'It drew one step. Now it has to go down. Tap “right”: it turns on the spot.', at: 'c-r' }, { say: 'Now it looks down, and one line is left. Tap “step”.', at: 'c-s' }, { say: 'The grey picture is covered. Tap “Draw”.', at: 'main' }] }, [1, 1, 0], Object.assign({ why: 'Step, right, step: the turn itself draws nothing.', win: 'Step, turn, step. The pen does card after card.' }, along, { tray: TRAY.first }));
  /** Right is the pen’s right: the thing the first new players stumbled over. */
  const yours1 = () => make({ answer: 'srs', level: 1, sister: 'yours', guide: [{ say: 'Now the pen looks down, along the grey line. Tap “step”.', at: 'c-s' }, { say: 'The next line goes to your left. For the pen, that is its right. Tap “right”.', at: 'c-r' }, { say: 'It turned to its own right. Now one more “step”.', at: 'c-s' }, { say: 'The grey picture is covered. Tap “Draw”.', at: 'main' }] }, [3, 1, 1], Object.assign({ why: 'Step, right, step: right is the pen’s right.', win: 'Turn yourself with the pen, and it is easy.' }, along, { tray: TRAY.first }));
  const times1 = () => make({ answer: '4s', level: 3, sister: 'square', guide: [{ say: 'Four steps in a row. One card can say how often. Tap “times”.', at: 'c-x' }, { say: 'Four times.', at: 'v-4' }, { say: 'And what comes four times? Tap “step”.', at: 'c-s' }, { say: 'Whatever stands in the frame is repeated. Tap “Draw”.', at: 'main' }] }, [0, 2, 0], Object.assign({ why: '4 times (step): one card and a number.', win: 'Four steps with two cards.' }, along));
  const hop = (o, D) => make(Object.assign({ answer: 'sh3s' }, o), [0, 1, 0], Object.assign({ why: 'Step, hop, 3 times (step): the hop leaves a gap.', win: 'Up with the pen, and down again.' }, D));
  /** From height 4 on: the hop, and the pen no longer draws along. */
  const waits1 = () => hop({ level: 4, sister: 'dashes', guide: [{ say: 'From here on the pen waits for you: nothing is drawn before you tap “Draw”. First “step”.', at: 'c-s' }, { say: 'Now a gap. “Hop” lifts the pen: one step on without a line. Tap it.', at: 'c-h' }, { say: 'Three steps are left. One card can say how often. Tap “times”.', at: 'c-x' }, { say: 'Three times.', at: 'v-3' }, { say: 'And what comes three times? Tap “step”. Whatever stands in the frame is repeated.', at: 'c-s' }, { say: 'Go through the row with your finger on the picture. Then tap “Draw”.', at: 'main' }] }, Object.assign({}, CUT, { w: 5, tray: TRAY.b }));
  const end1 = () => make({ answer: '3s)hrs', level: 5, sister: 'bigger', guide: [{ say: 'From here on the pen waits for “Draw”. Three steps to the right first: tap “times”.', at: 'c-x' }, { say: 'Three times.', at: 'v-3' }, { say: 'Three times a step.', at: 'c-s' }, { say: 'The frame takes in every new card. “End” closes it. Tap it.', at: 'c-)' }, { say: 'What comes now comes only once. “Hop” lifts the pen over the gap.', at: 'c-h' }, { say: 'Then it turns right …', at: 'c-r' }, { say: '… and draws one step down.', at: 'c-s' }, { say: 'Go through the row with your finger on the picture. Then tap “Draw”.', at: 'main' }] }, [0, 1, 0], Object.assign({ why: '3 times (step), hop, right, step: the end card closes the frame.', win: 'Behind the end card everything comes once.' }, CUT, { tray: TRAY.b }));
  const grow1 = () => make({ answer: '4gr', level: 8, sister: 'longer', guide: [{ say: 'From here on the pen waits for “Draw”. Each side is longer than the last: tap “times”.', at: 'c-x' }, { say: 'Four times. Whatever stands in the frame is repeated.', at: 'v-4' }, { say: 'The new card “grow”: one step in lap one, two in lap two …', at: 'c-g' }, { say: 'And a turn after each side.', at: 'c-r' }, { say: 'One, two, three, four steps. Let the pen draw.', at: 'main' }] }, [3, 2, 0], { still: true, tray: TRAY.g, why: '4 times (grow, right): one step more in every lap.', win: 'It grew all by itself.' });
  const mirror1 = () => make({ answer: '4msr', level: 4, sister: 'mirror', guide: [{ say: 'Stairs. A new card makes them short. First “times”.', at: 'c-x' }, { say: 'Four times.', at: 'v-4' }, { say: '“Mirror”: from here on right means left. The next one turns it back.', at: 'c-m' }, { say: 'A step.', at: 'c-s' }, { say: 'And “right”. Watch what the mirror does to it.', at: 'c-r' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 3, 0], { still: true, tray: 'shrlxm', why: '4 times (mirror, step, right): it turns the other way in every lap.', win: 'Right, left, right, left, with one card.' });
  const ink1 = () => make({ answer: 'ssis', level: 3, sister: 'ink', guide: [{ say: 'Two steps in the first ink. Tap “step”.', at: 'c-s' }, { say: 'And one more.', at: 'c-s' }, { say: 'The last line has the other ink. A new card changes it.', at: 'c-i' }, { say: 'Now the step.', at: 'c-s' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 2, 0], { still: true, tray: 'shrlxi', why: 'Step, step, other ink, step: the ink changes behind the card.', win: 'From there on in the other ink.' });
  const tri1 = () => make({ answer: 'srs', level: 2, sister: 'honeycomb', guide: [{ say: 'New paper, made of triangles. First a step.', at: 'c-s' }, { say: 'A turn is smaller here: only a sixth of the way round. Tap “right”.', at: 'c-r' }, { say: 'And a step again.', at: 'c-s' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 1, 0], { w: 6, h: 4, tri: true, tray: 'shrlx', why: 'Step, right, step: a turn is a sixth of the way round.', win: 'A small turn on this paper.' });
  yours1.once = 'yours'; times1.once = 'times'; waits1.once = 'waits'; end1.once = 'end'; grow1.once = 'grow'; mirror1.once = 'mirror'; ink1.once = 'ink'; tri1.once = 'triangles';
  for (const i of P.ideas) { const f = { end: end1, grow: grow1 }[(ideas[i.id] || {}).first] || { mirror: mirror1, ink: ink1, honeycomb: tri1 }[i.id] || (i.id === 'yours' ? yours1 : i.lv[0] < 3 ? null : i.lv[0] < 4 ? times1 : waits1); if (f) P.script['first_' + i.id] = f; }

  /* ================= Show me =================
     Where to look, and a question. No card of the answer is named. */
  const LOOK = {
    walk: ['pen', 'Go along the line from the pen. What does it do at the corner?'], yours: ['pen', 'Turn yourself the way the pen looks. On which side is the next line?'], square: ['lap', 'The pen has drawn this. Which way must it look before the next piece?'], stairs: ['lap', 'One stair. Which way does the pen look after it, and which way should it look?'], once: ['pen', 'What does the pen do only once, before something begins to repeat?'],
    dashes: ['lap', 'This piece comes back again and again. Where does the next one begin?'], gaps: ['lap', 'This piece comes back with its gap. Where does the pen lift?'], eight: ['lap', 'So many steps, and not so many cards. Which two numbers make them?'], bigger: ['lap', 'What comes several times in this piece, and what comes only once?'],
    plus: ['lap', 'The pen has to get out of here again. May it use a line twice?'], comb: ['lap', 'How does the pen get back to where this arm began?'], outline: ['lap', 'This piece comes back all along the edge. Where does the pen look after it?'], oblong: ['lap', 'This is half of the way round. What does the other half do?'],
    rows: ['lap', 'After this part, where should the pen stand to draw the next one just the same?'], corner: ['lap', 'The next one lies round the corner. Which way must the pen look then?'], chain: ['lap', 'The next square touches only a corner of this one. How does the pen get there?'], tail: ['pen', 'Go round the square with your finger. After how many sides are you at the tail?'],
    apart: ['lap', 'Between this one and the next there is a gap. Where can the pen cross it?'], overlap: ['lap', 'Where does this square end, and where does the next one begin?'], longer: ['lap', 'The first piece. What gets longer from piece to piece, and what stays the same?'], knot: ['pen', 'Follow the line from the pen and count the steps of each side.'],
    hash: ['lap', 'This is one round of the first repeat. What comes back inside it?'], nine: ['lap', 'Don’t count the small fields. Which bigger square comes back?'], ring: ['lap', 'This is one lap. Where does it stop, and where does it look?'], fence: ['lap', 'This much belongs to the first lap. It leaves gaps for the next one.'],
    mirror: ['pen', 'Follow the line from the pen. Where do right and left change places?'], ink: ['pen', 'Follow the line from the pen. Where does the ink change?'], honeycomb: ['lap', 'How many turns bring the pen all the way round on this paper?']
  };
  TR.helps['order.drawing'] = { ask: 'fits', kind: 'Be the pen: go along the picture with your finger and say what you do.', where: it => LOOK[it.idea] ? { at: LOOK[it.idea][0], say: LOOK[it.idea][1] } : null, decided: () => null };
})();
