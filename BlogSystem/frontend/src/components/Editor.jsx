import React, { useRef, useEffect, useState } from 'react'
import { Input, Card } from 'antd'

const { TextArea } = Input

const MarkdownEditor = ({ value, onChange }) => {
  return (
    <div>
      <TextArea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="使用 Markdown 编写内容..."
        rows={15}
        style={{
          fontFamily: 'Monaco, Consolas, monospace',
          fontSize: 14
        }}
      />
    </div>
  )
}

const HtmlEditor = ({ value, onChange }) => {
  return (
    <div>
      <TextArea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="使用 HTML 编写内容..."
        rows={15}
        style={{
          fontFamily: 'Monaco, Consolas, monospace',
          fontSize: 14
        }}
      />
    </div>
  )
}

const Editor = ({ value, onChange, type = 'markdown' }) => {
  if (type === 'markdown') {
    return <MarkdownEditor value={value} onChange={onChange} />
  }
  return <HtmlEditor value={value} onChange={onChange} />
}

export default Editor
