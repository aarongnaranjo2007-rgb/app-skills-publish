import { type FormEvent, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ApiError, apiFetch } from '../api/client.ts'
import type { Skill, SkillInput } from '../api/types.ts'
import { useAuth } from '../auth/auth-context.ts'
import { Field } from '../components/Field.tsx'
import { FormError } from '../components/FormError.tsx'
import { Markdown } from '../components/Markdown.tsx'
import { Spinner } from '../components/Spinner.tsx'
import { TagInput } from '../components/TagInput.tsx'
import { TextAreaField } from '../components/TextAreaField.tsx'
import { useApi } from '../hooks/useApi.ts'
import { LIMITS, type SkillErrors, validateSkill } from '../skills/validation.ts'

const EMPTY: SkillInput = { title: '', description: '', tags: [], content: '' }

export default function EditorPage() {
  const { slug } = useParams()
  const { user } = useAuth()
  const state = useApi<Skill>(slug ? `/skills/${encodeURIComponent(slug)}` : null)

  if (!slug) return <EditorForm key="new" />
  if (state.status === 'loading') return <Spinner />
  if (state.status === 'error') {
    return <Navigate to={`/skills/${slug}`} replace />
  }
  if (state.data.author.id !== user?.id) {
    return <Navigate to={`/skills/${slug}`} replace state={{ notice: 'Solo el autor puede editar esta Skill' }} />
  }
  return <EditorForm key={slug} skill={state.data} />
}

function EditorForm({ skill }: { skill?: Skill }) {
  const navigate = useNavigate()
  const [values, setValues] = useState<SkillInput>(
    skill ? { title: skill.title, description: skill.description, tags: skill.tags, content: skill.content } : EMPTY,
  )
  const [errors, setErrors] = useState<SkillErrors>({})
  const [formError, setFormError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const published = skill?.status === 'published'

  const set = <K extends keyof SkillInput>(key: K, value: SkillInput[K]) => setValues((v) => ({ ...v, [key]: value }))

  async function save(publish: boolean) {
    setFormError(undefined)
    const found = validateSkill(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload: SkillInput = { ...values, title: values.title.trim(), description: values.description.trim() }
    setSaving(true)
    let saved: Skill | undefined
    try {
      saved = skill
        ? await apiFetch<Skill>(`/skills/${skill.slug}`, { method: 'PATCH', body: payload })
        : await apiFetch<Skill>('/skills', { method: 'POST', body: payload })
      if (publish) await apiFetch(`/skills/${saved.slug}/publish`, { method: 'POST' })
      navigate(`/skills/${saved.slug}`)
    } catch (err) {
      if (!(err instanceof ApiError)) throw err
      if (saved) {
        // Se guardó pero no se pudo publicar (p. ej. 422 por contenido corto): se avisa en el detalle.
        navigate(`/skills/${saved.slug}`, { state: { notice: `Guardada como borrador. ${err.message}` } })
      } else if (err.details.length > 0) {
        setErrors(err.fieldErrors())
      } else {
        setFormError(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void save(false)
  }

  return (
    <section className="c-editor">
      <h1 className="c-page__title">{skill ? 'Editar Skill' : 'Nueva Skill'}</h1>
      <form className="c-editor__form" onSubmit={onSubmit} noValidate>
        <FormError message={formError} />
        <Field
          label="Título"
          value={values.title}
          maxLength={LIMITS.title[1]}
          hint={`${values.title.trim().length} / ${LIMITS.title[1]}`}
          error={errors.title}
          onChange={(e) => set('title', e.target.value)}
        />
        <TextAreaField
          label="Descripción"
          rows={2}
          value={values.description}
          max={LIMITS.description[1]}
          maxLength={LIMITS.description[1]}
          error={errors.description}
          onChange={(e) => set('description', e.target.value)}
        />
        <TagInput label="Etiquetas" tags={values.tags} error={errors.tags} onChange={(tags) => set('tags', tags)} />

        <div className="c-editor__split">
          <TextAreaField
            label="Contenido (Markdown)"
            className="c-editor__source"
            rows={18}
            value={values.content}
            max={LIMITS.content}
            maxLength={LIMITS.content}
            spellCheck={false}
            error={errors.content}
            onChange={(e) => set('content', e.target.value)}
          />
          <section className="c-editor__preview" aria-label="Vista previa">
            <h2 className="c-field__label">Vista previa</h2>
            <Markdown source={values.content || '*Sin contenido todavía.*'} />
          </section>
        </div>

        <div className="c-form__actions">
          <button type="submit" className="c-button c-button--ghost" disabled={saving}>
            {published ? 'Guardar cambios' : 'Guardar borrador'}
          </button>
          {!published && (
            <button type="button" className="c-button" disabled={saving} onClick={() => void save(true)}>
              Guardar y publicar
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
