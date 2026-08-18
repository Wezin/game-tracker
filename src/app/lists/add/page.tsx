import { createList } from "@/app/actions/lists";
import Link from "next/link";

export default function addListForm(){

    return(
        <div className="page max-w-2xl">
            <div className="page-header"> {/* header */}
                <h1 className="page-title">Create List</h1>
                <Link className="btn-text" href="/lists">← Back</Link> {/* Back button */}
            </div>

            <form action={createList} className="card mt-6 space-y-5 p-6">
                <div> {/* List name */}
                    <label className="field-label">List Name</label>
                    <input
                        name="name"
                        placeholder="Favourite Action Games"
                        className="input"
                        required
                    />
                </div>
                <div> {/* List description */}
                    <label className="field-label">Description</label>
                    <textarea
                        name="description"
                        placeholder="Games I believe have the best action"
                        className="textarea"
                        rows={3}
                    />
                </div>
                <button className="btn btn-primary">Create List</button>
            </form>
        </div>

    );
}