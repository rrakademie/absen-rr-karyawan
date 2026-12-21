import ReactQuill from 'react-quill-new'
import 'react-quill-new/dist/quill.snow.css'

const MODULES = {
  toolbar: [
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['clean'],
  ],
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Tulis keterangan di sini...',
}) {
  return (
    <div className="rra-quill">
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={MODULES}
        placeholder={placeholder}
      />
    </div>
  )
}

