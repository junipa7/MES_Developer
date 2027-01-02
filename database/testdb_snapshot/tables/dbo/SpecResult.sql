SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[SpecResult] (
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [Spec] smallint NOT NULL,
    [Result] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Judgment] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_SpecResult] PRIMARY KEY CLUSTERED ([Lot] ASC, [Seq] ASC, [Spec] ASC)
);
GO
