import { notFound } from "next/navigation"; //show 404 page
import { getListDetail } from "@/app/actions/lists";
import { ListDetailEditor } from "@/components/ListDetailEditor";


export default async function DisplayList(
    { params }: { params: Promise<{ listId: string }>}

) {
    const { listId } = await params; //assign parameter(listId) to listId variable

    const list = await getListDetail(listId);
    if (!list) notFound();

    return(
        <div className="page">
            <ListDetailEditor
                listId={listId}
                initialName={list.name}
                initialDescription={list.description}
                createdAtLabel={list.createdAtLabel}
                initialItems={list.items}
            />
        </div>
    )
}
