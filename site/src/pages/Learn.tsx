export default function Learn({ rest }: { rest: string[] }) { return <section className="hero"><h1>learn</h1><p>{rest.join("/")}</p></section> }
