import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/* The Gujarati letter જ (ja) drawn from Anek Gujarati Bold, so the mark never depends on a font loading. */
const JA =
  'M916.53173828125 658.060546875 739.8777465820312 802.539794921875 1016.6747436523438 1212.4498291015625H1335.4879150390625V1191.3316040039062ZM348.3956298828125 449.0899658203125 74.01556396484375 490.3431396484375V895.874267578125Q74.01556396484375 1068.5553588867188 154.62860107421875 1154.0925598144531Q235.24163818359375 1239.6297607421875 389.96771240234375 1239.6297607421875Q467.7491455078125 1239.6297607421875 525.948974609375 1218.8656311035156Q584.1488037109375 1198.1015014648438 630.9945373535156 1157.9890441894531Q677.8402709960938 1117.8765869140625 720.2335815429688 1058.8316040039062L924.6268920898438 776.1015014648438L722.9896240234375 604.9924926757812L501.9498291015625 929.2906494140625Q482.26470947265625 957.4924926757812 467.2396240234375 973.2450866699219Q452.21453857421875 988.9976806640625 438.439453125 995.7335510253906Q424.66436767578125 1002.4694213867188 407.2825927734375 1002.4694213867188Q378.59747314453125 1002.4694213867188 363.4965515136719 981.551025390625Q348.3956298828125 960.6326293945312 348.3956298828125 917.62744140625ZM806.0807495117188 -23.679931640625Q615.8662109375 -23.679931640625 518.18310546875 60.210784912109375Q420.5 144.10150146484375 420.5 309.186279296875V329.5230712890625Q420.5 397.7197265625 441.03662109375 452.9922180175781Q461.5732421875 508.26470947265625 498.9806823730469 563.7030029296875Q536.3881225585938 619.1412963867188 586.5230712890625 688.4111938476562L679.6182250976562 807.5847778320312L880.9636840820312 671.1787719726562L787.1268920898438 539.49365234375Q747.3967895507812 485.20184326171875 725.5092468261719 442.3341979980469Q703.6217041015625 399.466552734375 703.6217041015625 344.3829345703125V319.0628662109375Q703.6217041015625 263.052490234375 729.2252197265625 236.29730224609375Q754.8287353515625 209.5421142578125 806.0807495117188 209.5421142578125Q856.4844360351562 209.5421142578125 881.8379516601562 236.29730224609375Q907.1914672851562 263.052490234375 907.1914672851562 319.0628662109375V337.76470947265625Q907.1914672851562 392.84832763671875 884.3347778320312 437.7525939941406Q861.4780883789062 482.6568603515625 822.5963134765625 537.9036865234375L725.1245727539062 682.027099609375L927.88525390625 820.0178833007812L1027.2901000976562 685.07958984375Q1076.9700317382812 618.8379516601562 1113.3774719238281 562.3546752929688Q1149.784912109375 505.87139892578125 1169.9732055664062 449.33477783203125Q1190.1614990234375 392.79815673828125 1190.1614990234375 324.9498291015625V309.186279296875Q1190.1614990234375 143.9498291015625 1092.9559020996094 60.13494873046875Q995.7503051757812 -23.679931640625 806.0807495117188 -23.679931640625Z';

/**
 * Brand mark: જ in haldi yellow on a methi-green disc. The same artwork is the favicon
 * (src/app/icon.svg), so the browser tab and the header always match.
 */
export function BrandMark({
  className,
  inverse = false,
}: {
  className?: string;
  inverse?: boolean;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('shrink-0', className)}>
      <circle cx="32" cy="32" r="32" fill={inverse ? '#f2b630' : '#1d4a33'} />
      <path
        transform="translate(32 32.6) scale(0.02854 -0.02854) translate(-704.8 -607.9)"
        d={JA}
        fill={inverse ? '#123524' : '#f2b630'}
      />
    </svg>
  );
}

const TONES = {
  ink: 'text-ink',
  paper: 'text-paper',
  /** Storefront header. */
  brand: 'text-herb-deep',
  /** Storefront footer, on methi green. */
  'paper-gold': 'text-paper',
} as const;

/**
 * Mark + wordmark ("Jay Ambe", with "Namkeen" beside it from md up). Replaced by the uploaded
 * logo when one is set in admin. `subtitle` is accepted for older call sites but not shown:
 * the tagline now lives in the page copy, not squeezed under the name.
 */
export function Logo({
  name = 'Jay Ambe Namkeen',
  logoUrl,
  className,
  tone = 'ink',
  size = 'md',
}: {
  name?: string;
  logoUrl?: string | null;
  className?: string;
  tone?: keyof typeof TONES;
  size?: 'md' | 'lg' | 'header';
  subtitle?: string | null;
}) {
  const tl = useTranslations('components.layout.logo');
  const words = name.split(' ');
  const main = words.slice(0, 2).join(' ');
  const rest = words.slice(2).join(' ');
  return (
    <Link
      href="/"
      aria-label={tl('home', { name })}
      className={cn(
        'group inline-flex shrink-0 items-center gap-2.5 leading-none whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {logoUrl ? (
        // Admin-uploaded logos are arbitrary sizes; constrain height only.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} className={size === 'lg' ? 'h-14 w-auto' : 'h-10 w-auto'} />
      ) : (
        <>
          <BrandMark
            inverse={tone === 'paper-gold'}
            className={
              size === 'lg' ? 'size-12' : size === 'header' ? 'size-9 md:size-10' : 'size-9'
            }
          />
          <span className="flex items-baseline gap-1.5">
            <span
              className={cn(
                'font-semibold tracking-[-0.03em] [font-stretch:82%]',
                size === 'lg'
                  ? 'text-[2.1rem]'
                  : size === 'header'
                    ? 'text-[1.45rem] md:text-[1.6rem]'
                    : 'text-[1.4rem]',
              )}
            >
              {main}
            </span>
            {rest && (
              <span
                className={cn(
                  'hidden font-normal tracking-[-0.01em] [font-stretch:82%] opacity-70 md:inline',
                  size === 'lg' ? 'text-[1.4rem]' : 'text-[1.05rem]',
                )}
              >
                {rest}
              </span>
            )}
          </span>
        </>
      )}
    </Link>
  );
}
