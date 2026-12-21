import { Fragment } from 'react';
import { listNames, OTHER_FRAMEWORKS } from '../brand/frameworks';

/** Getting-started note pointing users of the other frameworks to their own package and docs. */
export function OtherFrameworks() {
  return (
    <p>
      Using {listNames(OTHER_FRAMEWORKS).replace(/ and ([^ ]+)$/, ' or $1')}? The same grid is available as{' '}
      {OTHER_FRAMEWORKS.map((f, i) => (
        <Fragment key={f.id}>
          {i === 0 ? '' : i === OTHER_FRAMEWORKS.length - 1 ? ' and ' : ', '}
          <a href={`${f.docs}getting-started`}>
            <code>{f.pkg}</code>
          </a>
        </Fragment>
      ))}
      , each with its own docs. The framework switcher in the header opens the page you&apos;re reading in another framework&apos;s docs.
    </p>
  );
}
